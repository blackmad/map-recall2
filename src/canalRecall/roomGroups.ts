// The near-room tiers' groups (threeBuildingsBrowser.ts setFeaturesNow), worked out on every regroup. The rider crosses into
// another z20 tile every few seconds, and each time only a few stores come or go; what the rest of a `near:` list says
// about them (who touches whom, who stands across the street) is kept with the list, which stays the same array until its
// buildings change (segmentedGrouping.ts).
import type { Feature } from './threeBuildingFeatures.js';
import { ROOMS_PREFIX, roomTileOfFeature } from './nearRooms.js';
import { TouchIndex, layoutOnly, roomFacingOn, roomLayoutOn } from './roomLayout.js';
import { CELL_ROOMS_PREFIX, cellRoomCellsOn, cellRoomTileOfFeature, cellRoomTilesOfFeature } from './shopCellRooms.js';
import type { RoomStores } from './roomGate.js';
import { specRoomsOn } from './specRooms.js';
import { STREET_REACH_M } from './streetFronts.js';

interface HeldList { index: TouchIndex; geometries: unknown[]; extras: Map<string, { members: readonly Feature[]; facing: boolean; extra: Feature[] }> }

const sameItems = (a: readonly unknown[], b: readonly unknown[]): boolean => a.length === b.length && a.every((x, i) => x === b[i]);

export class RoomGrouper {
  private readonly held = new WeakMap<readonly Feature[], HeldList>();
  private readonly shops = new WeakMap<readonly Feature[], { of: number; specs: boolean; shops: Feature[] }>();
  /** Neighbour searches made (tests and diagnostics). */
  searches = 0;
  /** The stores of each room list the last `group` made, and the `near:` lists they came from (roomGate.ts). */
  stores: ReadonlyMap<string, RoomStores> = new Map();

  /** `groups` plus a `rooms:<z18>` and `cellrooms:<z20>` list of the shops of its `near:` lists whose tile is in `tiles` / `cellTiles`; `waits`: only these shops still need a room. */
  group(groups: Map<string, Feature[]>, tiles: ReadonlySet<string>, cellTiles: ReadonlySet<string> = new Set(), waits: ReadonlySet<string> | null = null): Map<string, Feature[]> {
    // Room key -> its stores, by the `near:` list they came from.
    const rooms = new Map<string, Map<Feature[], Feature[]>>();
    const specs = specRoomsOn(), byCell = cellRoomCellsOn(), layout = roomLayoutOn(), facing = roomFacingOn();
    for (const [key, list] of groups) {
      if (!key.startsWith('near:')) continue;
      const add = (k: string, f: Feature) => {
        let lists = rooms.get(k);
        if (!lists) rooms.set(k, lists = new Map());
        const l = lists.get(list);
        if (l) l.push(f); else lists.set(list, [f]);
      };
      for (const f of this.shopsOf(list, specs)) {
        if (waits && !waits.has(String(f.properties.id ?? ''))) continue; // the shared kit furnished every bay of it
        const rk = f.properties.shopTemplate ? roomTileOfFeature(f) : null;
        if (rk && tiles.has(rk)) add(ROOMS_PREFIX + rk, f);
        // The cell-room tier (shopCellRooms.ts): the store's cell rooms, by its footprint centre's z20 tile; with
        // `?cellRoomCells` in every near z20 tile its rings touch (each chunk builds the cells whose glass is in its tile).
        if (cellTiles.size && byCell) { for (const ck of cellRoomTilesOfFeature(f)) if (cellTiles.has(ck)) add(CELL_ROOMS_PREFIX + ck, f); continue; }
        const ck = cellTiles.size ? cellRoomTileOfFeature(f) : null;
        if (ck && cellTiles.has(ck)) add(CELL_ROOMS_PREFIX + ck, f);
      }
    }
    const stores = new Map<string, RoomStores>();
    this.stores = stores;
    if (!rooms.size) return groups;
    const nearKeys = new Map<Feature[], string>();
    for (const [key, list] of groups) if (key.startsWith('near:')) nearKeys.set(list, key);
    const out = new Map(groups);
    for (const [k, lists] of rooms) {
      const members = [...lists.values()].flat();
      stores.set(k, { near: [...lists.keys()].map(l => nearKeys.get(l)!), ids: members.map(f => String(f.properties.id ?? '')) });
      // roomLayout.ts: each room list also carries its stores' row neighbours from the same `near:` list (layout only), so
      // the stores' cells are cut in the walls chunk where the rooms chunk builds them.
      if (layout) for (const [list, own] of lists) members.push(...this.neighbours(k, list, own, facing));
      out.set(k, members);
    }
    return out;
  }

  /** The stores of a `near:` list: a few dozen of its hundreds of houses, and all that a regroup has to ask about. */
  private shopsOf(list: readonly Feature[], specs: boolean): readonly Feature[] {
    let held = this.shops.get(list);
    // Lane 2d-f (specRooms.ts): a storefront spec's open windows have cell rooms only (no template room).
    if (!held || held.of !== list.length || held.specs !== specs) this.shops.set(list, held = { of: list.length, specs, shops: list.filter(f => f.properties.shopTemplate || (specs && f.properties.frontGlass)) });
    return held.shops;
  }

  private neighbours(key: string, list: Feature[], members: Feature[], facing: boolean): Feature[] {
    let held = this.held.get(list);
    // A feature may be given another geometry in place (ThreeBuildings.groupOf checks the same).
    if (!held || !list.every((f, i) => f.geometry === held!.geometries[i])) this.held.set(list, held = { index: new TouchIndex(list), geometries: list.map(f => f.geometry), extras: new Map() });
    const known = held.extras.get(key);
    if (known && known.facing === facing && sameItems(known.members, members)) return known.extra;
    this.searches++;
    const near = held.index.around(members);
    if (facing) { const seen = new Set(near); for (const g of held.index.within(members, STREET_REACH_M)) if (!seen.has(g)) near.push(g); }
    const extra = near.map(layoutOnly);
    held.extras.set(key, { members, facing, extra });
    return extra;
  }
}
