/** The shop tiles near the player, fetched when a click first needs them (nothing at ride start). */
import { shopTileOf, shopTilePath, type ShopEntry, type ShopTileFile } from './format.ts';

export interface ShopOnPand { pand: string; shop: ShopEntry }
/** A front can stand just over a tile edge from the click. */
const EDGE_M = 25;

export class ShopTiles {
  private readonly tiles = new Map<string, ShopOnPand[]>();
  private readonly loads = new Map<string, Promise<void>>();
  private engaged = false;
  private centre = '';
  constructor(private base: string, private readonly fetchImpl: typeof fetch = (...args) => fetch(...args)) {}

  setBase(base: string): void {
    if (base === this.base) return;
    this.base = base;
    this.tiles.clear(); this.loads.clear();
    this.engaged = false; this.centre = '';
  }

  /** Once a click has asked, keep the tile under the rider warm. Free before that. */
  follow(lng: number, lat: number): void {
    if (!this.engaged) return;
    const centre = shopTileOf(lng, lat).join('/');
    if (centre === this.centre) return;
    this.centre = centre;
    void this.ensure(lng, lat);
  }

  /** Every shop on the tiles at a point, or null while one is still to come. */
  near(lng: number, lat: number): ShopOnPand[] | null {
    const paths = this.paths(lng, lat);
    return paths.every(p => this.tiles.has(p)) ? paths.flatMap(p => this.tiles.get(p)!) : null;
  }

  async ensure(lng: number, lat: number): Promise<void> {
    this.engaged = true;
    await Promise.all(this.paths(lng, lat).map(p => {
      let load = this.loads.get(p);
      if (!load) this.loads.set(p, load = this.load(p));
      return load;
    }));
  }

  private paths(lng: number, lat: number): string[] {
    const dy = EDGE_M / 111_320, dx = dy / Math.cos(lat * Math.PI / 180);
    return [...new Set([[-dx, -dy], [dx, -dy], [-dx, dy], [dx, dy]].map(([x, y]) => shopTilePath(...shopTileOf(lng + x, lat + y))))];
  }

  private async load(path: string): Promise<void> {
    const base = this.base;
    let rows: ShopOnPand[] = [];
    try {
      const response = await this.fetchImpl(new URL(path, base).href);
      // A tile with no shops is not published; a dev server may answer it with a page.
      const file = response.ok ? await response.json() as ShopTileFile : null;
      rows = Object.entries(file?.shops ?? {}).flatMap(([pand, shops]) => shops.map(shop => ({ pand, shop })));
    } catch { /* no card for a tile that did not come */ }
    if (base === this.base) this.tiles.set(path, rows);
  }
}
