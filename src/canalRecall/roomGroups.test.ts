// node --import tsx --test src/canalRecall/roomGroups.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ORIGIN, type Feature } from './threeBuildingFeatures.js';
import { ROOMS_PREFIX, nearRoomTiles, roomTileOfFeature } from './nearRooms.js';
import { RoomGrouper } from './roomGroups.js';
import { TouchIndex, layoutOnly, roomFacingOn, roomLayoutOn } from './roomLayout.js';
import { CELL_ROOMS_PREFIX, cellRoomCellsOn, cellRoomTileOfFeature, cellRoomTilesOfFeature, nearCellRoomTiles } from './shopCellRooms.js';
import { specRoomsOn } from './specRooms.js';
import { STREET_REACH_M } from './streetFronts.js';

/** The same answer worked out afresh, as ThreeBuildings did before RoomGrouper. */
function withRoomGroups(groups: Map<string, Feature[]>, tiles: ReadonlySet<string>, cellTiles: ReadonlySet<string> = new Set(), waits: ReadonlySet<string> | null = null): Map<string, Feature[]> {
  const rooms = new Map<string, Feature[]>();
  const add = (k: string, f: Feature) => { const l = rooms.get(k); if (l) l.push(f); else rooms.set(k, [f]); };
  for (const [key, list] of groups) {
    if (!key.startsWith('near:')) continue;
    for (const f of list) {
      // Lane 2d-f (specRooms.ts): a storefront spec's open windows have cell rooms only (no template room).
      const specGlass = !!f.properties.frontGlass && specRoomsOn();
      if (!f.properties.shopTemplate && !specGlass) continue;
      if (waits && !waits.has(String(f.properties.id ?? ''))) continue;
      const rk = f.properties.shopTemplate ? roomTileOfFeature(f) : null;
      if (rk && tiles.has(rk)) add(ROOMS_PREFIX + rk, f);
      // The cell-room tier (shopCellRooms.ts): the store's cell rooms, by its footprint centre's z20 tile; with
      // `?cellRoomCells` in every near z20 tile its rings touch (each chunk builds the cells whose glass is in its tile).
      if (cellTiles.size && cellRoomCellsOn()) { for (const ck of cellRoomTilesOfFeature(f)) if (cellTiles.has(ck)) add(CELL_ROOMS_PREFIX + ck, f); continue; }
      const ck = cellTiles.size ? cellRoomTileOfFeature(f) : null;
      if (ck && cellTiles.has(ck)) add(CELL_ROOMS_PREFIX + ck, f);
    }
  }
  if (!rooms.size) return groups;
  // roomLayout.ts: each room list also carries its stores' row neighbours from the same `near:` list (layout only), so
  // the stores' cells are cut in the walls chunk where the rooms chunk builds them.
  if (roomLayoutOn()) {
    const home = new Map<Feature, Feature[]>();
    for (const [key, list] of groups) if (key.startsWith('near:')) for (const f of list) home.set(f, list);
    const indexes = new Map<Feature[], TouchIndex>();
    for (const [k, l] of rooms) {
      const extra: Feature[] = [];
      for (const [list, members] of groupBy(l, f => home.get(f))) {
        if (!list) continue;
        let index = indexes.get(list);
        if (!index) indexes.set(list, index = new TouchIndex(list));
        const near = index.around(members);
        if (roomFacingOn()) { const seen = new Set(near); for (const g of index.within(members, STREET_REACH_M)) if (!seen.has(g)) near.push(g); }
        for (const g of near) extra.push(layoutOnly(g));
      }
      if (extra.length) rooms.set(k, [...l, ...extra]);
    }
  }
  const out = new Map(groups);
  for (const [k, l] of rooms) out.set(k, l);
  return out;
}
function groupBy<T, K>(items: readonly T[], key: (t: T) => K): Map<K, T[]> {
  const out = new Map<K, T[]>();
  for (const t of items) { const k = key(t), l = out.get(k); if (l) l.push(t); else out.set(k, [t]); }
  return out;
}

const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const ll = (x: number, y: number): [number, number] => [ORIGIN.lng + x / kx, ORIGIN.lat + y / 110_540];
const house = (i: number, row: number, shop: boolean): Feature => ({
  type: 'Feature', properties: { id: `way/${row}-${i}`, height: 12, ...(shop ? { shopTemplate: 'bakery' } : {}) },
  geometry: { type: 'Polygon', coordinates: [[ll(i * 6, row * 30), ll(i * 6 + 6, row * 30), ll(i * 6 + 6, row * 30 + 10), ll(i * 6, row * 30 + 10), ll(i * 6, row * 30)]] },
} as unknown as Feature);
/** A shopping street: two near lists end to end, a shop in every third house. */
const street = (from: number, to: number): Feature[] => Array.from({ length: (to - from) * 3 }, (_, n) => house(from + n % (to - from), Math.floor(n / (to - from)), n % 3 === 0));
const flat = (groups: Map<string, Feature[]>) => [...groups].map(([k, l]) => `${k}=${l.map(f => `${f.properties.id}${JSON.stringify(f.properties)}`).join(',')}`);

test('a ride down a shopping street gets the rooms worked out afresh, with few neighbour searches', () => {
  const groups = new Map<string, Feature[]>([['coarse:1', []], ['near:a', street(0, 30)], ['near:b', street(30, 60)], ['extras:a', []]]);
  const rooms = new RoomGrouper();
  let tiles = new Set<string>(), cells = new Set<string>(), calls = 0, lists = 0;
  for (let x = -40; x < 400; x += 1) {
    const at = ll(x, 20);
    tiles = nearRoomTiles(at, tiles); cells = nearCellRoomTiles(at, cells);
    // Halfway a building of the second list is replaced, one store closes, and one house is given another geometry in place.
    if (x === 150) groups.set('near:b', [...groups.get('near:b')!.slice(1), house(99, 0, true)]);
    if (x === 170) delete groups.get('near:a')![3].properties.shopTemplate;
    if (x === 190) (groups.get('near:b')![4] as { geometry: unknown }).geometry = house(33, 9, false).geometry;
    const got = rooms.group(groups, tiles, cells), want = withRoomGroups(groups, tiles, cells);
    assert.deepEqual(flat(got), flat(want), `at ${x} m`);
    calls++; lists += [...got.keys()].filter(k => k.startsWith(ROOMS_PREFIX) || k.startsWith(CELL_ROOMS_PREFIX)).length;
  }
  assert.ok(lists > 2000, `${lists} room lists over ${calls} regroups`);
  assert.ok(rooms.searches < lists / 20, `${rooms.searches} searches for ${lists} lists`);
});

test('no shop near: the groups come back as they were', () => {
  const groups = new Map<string, Feature[]>([['near:a', street(0, 9)]]);
  assert.equal(new RoomGrouper().group(groups, new Set(['1/1']), new Set()), groups);
});

test('with the shared kit only the shops that still wait for a room get one, also when that changes on the way', () => {
  const groups = new Map<string, Feature[]>([['near:a', street(0, 30)]]), rooms = new RoomGrouper(), waits = new Set<string>();
  const at = ll(60, 20), tiles = nearRoomTiles(at, new Set<string>()), cells = nearCellRoomTiles(at, new Set<string>());
  const shops = groups.get('near:a')!.filter(f => f.properties.shopTemplate).map(f => String(f.properties.id));
  assert.equal(rooms.group(groups, tiles, cells, waits), groups, 'every bay is furnished: no room list');
  for (const id of [...shops, shops[4], shops[7]]) {
    if (!waits.delete(id)) waits.add(id);
    assert.deepEqual(flat(rooms.group(groups, tiles, cells, waits)), flat(withRoomGroups(groups, tiles, cells, waits)));
  }
});
