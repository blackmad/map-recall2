// Lane shop-glass-20261212 (feedback cluster A and the round-48 regressions, David 2026-12-12; shopCellRooms.ts): rooms
// per cell tile (bdf1d78b, 8396709d, aab904f3), lit far panes, glass in front of rooms (de1c32da, d4e8e0ab, 028002dc),
// rooms clipped to the footprint and curve facets glazed (2a6c7f00, 969841cf), and the "half window" (60832119, cdcf78a1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildChunk, type Chunk } from './threeBuildingMesh.js';
import { cellPaneBase, cellPaneTileId, cellRoomTileOf, cellRoomTilesOfFeature, cellRoomTileOfFeature, CELL_PANE_SUFFIX, paneFillDefines, roomDepthIn, ROOM_CLIP_MARGIN_M } from './shopCellRooms.js';
import { lookAtlasStamp } from './look/lookAtlas.js';
import { chunkDigest, club, clubStreets, corner, cornerRing, cornerStreets, curve, concaveRing, curveStreets, hema, hemaStreets, HEMA_RING, LANE_OFF, local, origin, withFlags } from './shopGlassFixtures.js';

const ON = { shopCellRooms: true, shop3dInteriors: true, shopCornerWrap: true } as const;
const build = (b: typeof hema, s: Float32Array, mode: 'walls' | 'rooms' | 'cellRooms', flags: Record<string, boolean> = {}, cellTile?: string): Chunk =>
  withFlags({ ...ON, ...flags }, () => buildChunk([b], origin, mode, s, [], [], cellTile ? { cellTile } : {}));

/**
 * Byte identity with every lane flag off: the digests of the fixtures' walls, rooms and cellRooms chunks as the base
 * (integrate/20261206 at b8fc91cebd, before this lane) built them.
 */
const BASE: Record<string, string> = {
  // hema:walls and club:walls re-taken 2026-12-26 (were 0510d37bdac66a82, 1f371a4fd123e744): every shop door is drawn to be told
  // from the panes beside it (PR 830, retailFront.ts doorUnit; David on Damrak 89, "will this shop still have a door?"). No room moved.
  // hema:rooms and hema:cellRooms re-taken 2026-12-22 (were 0b37fac839e357fb, 2159da351e13bebc): PR 566's unflagged HEMA
  // department windows (shopProps recipes-2.ts, `tpl === 'hema' && vi !== 0`: clothing, stationery, home textiles; David
  // 2026-12-21 "vary the windows") furnish HEMA's other windows; walls did not move.
  // hema:walls and club:walls re-taken 2026-12-22 (were b56868f060a8de1c, a14810e27a322a37): plain wall draws its brick to
  // scale and a pier beside a front takes the wall's colour (threeBuildingMesh.ts plainWallUv, pierTint); no room moved.
  'hema:walls': '80ec56b6a3ca3722', 'hema:rooms': '676298eb5cf82454', 'hema:cellRooms': 'f06d0b8cc14e6b1f',
  // club:walls re-taken 2026-12-17 (was edbac1cfa1da5c73): the unflagged 12-13/14 storefront fixes on main (frontage clamp,
  // sign flush, fascia clearances) moved Club 204's walls; the other five digests did not move.
  // club:cellRooms re-taken 2026-12-19 (was 607afcad07c764c9): the unflagged wheel-sized torus in shopProps toTris.ts (PR 455,
  // note 4656f826: 12 sides round, 3 round the tube) redraws a ring prop in Club 204's rooms; nothing else moved.
  // club:walls re-taken 2026-12-22 (was fc80b600153b75fa): PR 508's unflagged storefront reworks (retailFront.ts glass
  // names fitted per pane, tiled risers, chainLook) moved Club 204's walls; its rooms and cell rooms did not move.
  // club:walls re-taken 2026-12-25 (was 33526e398c6b0ef4): one or two bikes before a bike shop, on rounder wheels (David's
  // "still too many bikes"; shopProps/layout.ts).
  // club:walls re-taken 2026-12-23 (was ee0c71a2f0663ffd): Club 204 is a bike shop, and its bikes have real tyres now
  // (bikes/cityBike.ts); its rooms and cell rooms did not move.
  // club:* walls and rooms re-taken 2026-12-25 (were 33526e398c6b0ef4, 4f53cda18c2baa0c): on both counts (bikes too): one of its
  // windows stands before a wall more than 0.3 m back and now gets its room too (threeBuildingMesh.ts KIT_ROOM_STEP_MAX_M).
  'club:walls': '14f4c84688754496', 'club:rooms': 'cbdbcd823972bd79', 'club:cellRooms': '925aa4841851dfbd',
};
// Lane storefront-20261217's flags (frontFit, paneGlass, frontTone, roomFade; default on, pinned in frontFit.test.ts).
const STOREFRONT_20261217_OFF = { frontFit: false, paneGlass: false, frontTone: false, roomFade: false, roomBackstop: false, cutColumns: false, businessRooms: false, signLine: false, wholeFront: false } as const;
test('every lane flag off is byte-identical to the base on HEMA and Club 204', () => {
  for (const [name, b, s] of [['hema', hema, hemaStreets], ['club', club, clubStreets]] as const)
    for (const mode of ['walls', 'rooms', 'cellRooms'] as const) assert.equal(chunkDigest(build(b, s, mode, { ...LANE_OFF, chainFrontOnce: false, specFit: false, chainUnits: false, hotelPlain: false, cornerMeet: false, ...STOREFRONT_20261217_OFF, chainFronts: false, frontEnds: false })), BASE[`${name}:${mode}`], `${name} ${mode}`);
});

test('cell pane range ids: per tile, and the building they belong to', () => {
  const id = 'NL.IMBAG.Pand.0363100012093995';
  assert.equal(cellPaneTileId(id, '538452/344628'), `${id}${CELL_PANE_SUFFIX}@538452/344628`);
  assert.equal(cellPaneBase(cellPaneTileId(id, '538452/344628')), id);
  assert.equal(cellPaneBase(id + CELL_PANE_SUFFIX), id);
  assert.equal(cellPaneBase(id), null);
  assert.equal(cellPaneBase(`${id}:pane`), null);
});

test('A1 (bdf1d78b "why black?"): a long store\'s cell rooms build tile by tile, every cell exactly once', () => {
  // HEMA's 41 m block: its centre tile is one of several its cells' glass falls in.
  const tiles = cellRoomTilesOfFeature({ geometry: { type: 'Polygon', coordinates: [HEMA_RING] } });
  assert.ok(tiles.includes(cellRoomTileOfFeature({ geometry: { type: 'Polygon', coordinates: [HEMA_RING] } })!));
  const walls = build(hema, hemaStreets, 'walls');
  const paneTiles = walls.ranges.filter(r => cellPaneBase(r.id) === hema.id).map(r => r.id.split('@')[1]);
  assert.ok(paneTiles.length >= 3, `panes in ${paneTiles.length} tiles`);
  for (const t of paneTiles) assert.ok(tiles.includes(t), `the footprint's tiles cover the cell tile ${t}`);
  assert.ok(!walls.ranges.some(r => r.id === hema.id + CELL_PANE_SUFFIX), 'no whole-store pane range');
  // Each tile's chunk builds only its cells; together they are the whole store's rooms.
  const all = build(hema, hemaStreets, 'cellRooms'), parts = paneTiles.map(t => build(hema, hemaStreets, 'cellRooms', {}, t));
  assert.ok(parts.every(p => p.vertexCount > 0));
  assert.equal(parts.reduce((n, p) => n + p.vertexCount, 0), all.vertexCount);
  const elsewhere = cellRoomTileOf(origin.lng - 0.01, origin.lat);
  assert.equal(build(hema, hemaStreets, 'cellRooms', {}, elsewhere).vertexCount, 0, 'a tile with none of its cells builds nothing');
  // Off: one range for the store, and the cellTile option is ignored.
  const off = build(hema, hemaStreets, 'walls', { cellRoomCells: false });
  assert.ok(off.ranges.some(r => r.id === hema.id + CELL_PANE_SUFFIX));
  assert.equal(chunkDigest(build(hema, hemaStreets, 'cellRooms', { cellRoomCells: false }, paneTiles[0])), chunkDigest(build(hema, hemaStreets, 'cellRooms', { cellRoomCells: false })));
});

/** The brightest flat luma, and the textured vertices, of a chunk over a set of ranges. */
function rangeLuma(c: Chunk, pick: (id: string) => boolean): { max: number; textured: number } {
  let max = 0, textured = 0;
  for (const r of c.ranges) if (pick(r.id)) for (let v = r.start; v < r.start + r.count; v++) {
    if (c.uvs[v * 2] !== 0.5 || c.uvs[v * 2 + 1] !== 0.5) { textured++; continue; }
    max = Math.max(max, 0.2126 * c.tints[v * 4] + 0.7152 * c.tints[v * 4 + 1] + 0.0722 * c.tints[v * 4 + 2]);
  }
  return { max, textured };
}
test('A1: the far cell pane is the store\'s goods, else a lit glass, not near-black', () => {
  const pick = (id: string) => cellPaneBase(id) === hema.id;
  // Lane storefront-20261217: paneGlass (default on) draws lit glass in every room bay until its room arrives, so the
  // legacy near-black pane only exists with it off too; `on` keeps the defaults.
  const off = rangeLuma(build(hema, hemaStreets, 'walls', { cellPaneGoods: false, paneGlass: false }), pick), on = rangeLuma(build(hema, hemaStreets, 'walls'), pick);
  assert.ok(off.textured === 0 && off.max < 50, `off: ${JSON.stringify(off)}`);
  assert.ok(on.max > 80, `a store without goods: lit glass, ${JSON.stringify(on)}`);
  // A store with a goods layer paints them in its far panes (or lit glass where its look has none).
  const withGoods = { ...club, retailFront: { ...(club as unknown as { retailFront: object }).retailFront, goods: 300 } } as typeof club;
  // (Its look carries goods only with the retail-real pages on, as the template front's own panes: same fillPanes.)
  const g = rangeLuma(build(withGoods, clubStreets, 'walls'), id => cellPaneBase(id) === club.id);
  assert.ok(g.textured > 0 || g.max > 80, `a goods store's far panes: ${JSON.stringify(g)}`);
});

/** Vertices of a chunk more than `tol` m outside a lng/lat ring. */
function outside(c: Chunk, ring: Array<[number, number]>, tol = 0.05): number {
  const p = ring.map(q => local(...q));
  const dist = (x: number, y: number) => {
    let inside = false, d = Infinity;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [xi, yi] = p[i], [xj, yj] = p[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
      const ex = xj - xi, ey = yj - yi, t = Math.max(0, Math.min(1, ((x - xi) * ex + (y - yi) * ey) / (ex * ex + ey * ey)));
      d = Math.min(d, Math.hypot(x - xi - t * ex, y - yi - t * ey));
    }
    return inside ? 0 : d;
  };
  let n = 0;
  for (let v = 0; v < c.vertexCount; v++) if (dist(c.positions[v * 3], c.positions[v * 3 + 1]) > tol) n++;
  return n;
}
test('round 48 (2a6c7f00 "weird when I\'m close"): rooms behind a rounded corner or a concave curve stay inside the footprint', () => {
  // With the clip on, the curve's ~1 m facets carry rooms (they had none) and no room vertex stands in the street.
  const off = build(corner, cornerStreets, 'cellRooms', { roomGlass: false, roomClip: false }), on = build(corner, cornerStreets, 'cellRooms');
  assert.ok(on.vertexCount > off.vertexCount, `curve rooms: ${off.vertexCount} -> ${on.vertexCount} vertices`);
  assert.equal(outside(on, cornerRing()), 0, 'corner: no room vertex in the street');
  assert.equal(outside(build(curve, curveStreets, 'cellRooms'), concaveRing()), 0, 'concave: cell rooms inside');
  assert.equal(outside(build(curve, curveStreets, 'rooms'), concaveRing()), 0, 'concave: template rooms inside');
});

test('round 48 (969841cf "awful black corner"): a rounded shop corner\'s 1 m facets get glass and rooms', () => {
  const panes = (c: Chunk) => c.ranges.filter(r => cellPaneBase(r.id) === corner.id).reduce((n, r) => n + r.count, 0);
  const off = build(corner, cornerStreets, 'walls', { roomClip: false }), on = build(corner, cornerStreets, 'walls');
  assert.ok(panes(on) >= panes(off) + 6 * 6, `curve panes: ${panes(off)} -> ${panes(on)}`);
  const rooms = build(corner, cornerStreets, 'cellRooms');
  assert.equal(outside(rooms, cornerRing()), 0, 'the corner rooms stay inside');
});

test('roomDepthIn: full depth in a deep box, a wall\'s margin short of a near back wall, stepped pieces skipped', () => {
  const box = [{ x0: 0, y0: 0, x1: 10, y1: 0 }, { x0: 10, y0: 0, x1: 10, y1: 10 }, { x0: 10, y0: 10, x1: 0, y1: 10 }, { x0: 0, y0: 10, x1: 0, y1: 0 }];
  const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
  assert.equal(roomDepthIn(e, 2, 6, box, 2.4, box[0]), 2.4);
  const thin = box.map(s => ({ ...s, y0: Math.min(s.y0, 1.5), y1: Math.min(s.y1, 1.5) }));
  assert.ok(Math.abs(roomDepthIn(e, 2, 6, thin, 2.4, thin[0]) - (1.5 - ROOM_CLIP_MARGIN_M)) < 1e-9);
  const stepped = [...box, { x0: 4, y0: 0.05, x1: 8, y1: 0.05 }];
  assert.equal(roomDepthIn(e, 2, 6, stepped, 2.4, box[0]), 2.4);
});

/** Triangles of a chunk (all its indices / 3). */
const tris = (c: Chunk) => c.indices.length / 3;
test('A2 (de1c32da "why no glass?"): every room carries its glass; the cells of a front share one room', () => {
  const off = build(hema, hemaStreets, 'cellRooms', { roomGlass: false }), on = build(hema, hemaStreets, 'cellRooms', { roomGlass: true });
  assert.ok(tris(on) > tris(off), `cell rooms: ${tris(off)} -> ${tris(on)} tris`);
  const tOff = build(hema, hemaStreets, 'rooms', { roomGlass: false }), tOn = build(hema, hemaStreets, 'rooms', { roomGlass: true });
  assert.ok(tris(tOn) > tris(tOff), `template rooms: ${tris(tOff)} -> ${tris(tOn)} tris`);
  // The walls chunk does not change for the glass.
  assert.equal(chunkDigest(build(hema, hemaStreets, 'walls', { roomGlass: false })), chunkDigest(build(hema, hemaStreets, 'walls')));
});

test('A3 the "half window" (60832119, cdcf78a1): paneFill shallows the shader rooms and keeps its own atlas stamp', () => {
  assert.deepEqual(paneFillDefines(false), {});
  assert.deepEqual(paneFillDefines(true), { SHOP_PANE_FILL: '' });
  const src = 'https://example.org/canal-drive/bundle.js?v=abc123';
  const on = withFlags({ paneFill: true }, () => lookAtlasStamp(src, ''));
  assert.ok(on?.startsWith('abc123') && !on.includes('paneFill'));
  withFlags({ paneFill: false }, () => assert.equal(lookAtlasStamp(src, ''), `${on}~paneFill0`));
});
test('roomDepthIn: a front that bends 10 degrees is no back wall (Our Closet, Haarlemmerdijk, note 0e03d1c8 "why black?")', () => {
  // The glass runs over 5 m; from 3 m on, the pand's own wall turns 10 degrees into the building.
  const k = Math.tan(10 * Math.PI / 180), seg = (x0: number, y0: number, x1: number, y1: number) => ({ x0, y0, x1, y1 });
  const ring = [seg(0, 0, 3, 0), seg(3, 0, 5, 2 * k), seg(5, 2 * k, 5, 12), seg(5, 12, 0, 12), seg(0, 12, 0, 0)];
  const edge = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
  assert.equal(roomDepthIn(edge, 1, 4.6, ring, 2.4, ring[0]), 2.4);
});
