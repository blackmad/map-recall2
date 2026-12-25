/**
 * Tiles of a street set (engine/streetLifeLayer.ts) put together, `side` by `side` to a file: a set has hundreds of tiles of a few
 * hundred bytes, and the site's host takes 20,000 files (2026-12-25: a deploy was refused over it). An index with `pack` says so;
 * without it every tile is a file of its own. Pure but for the fetch handed in.
 */
export const TILE_PACK = 4;
export interface TilePack { version: 1; tiles: Record<string, unknown> }

export const packKeyOf = (tile: string, side: number): string => {
  const [i, j] = tile.split('_').map(Number);
  return `${Math.floor(i / side)}_${Math.floor(j / side)}`;
};
export function packTiles(tiles: Iterable<readonly [string, unknown]>, side = TILE_PACK): Map<string, TilePack> {
  const out = new Map<string, TilePack>();
  for (const [k, t] of [...tiles].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const key = packKeyOf(k, side);
    (out.get(key) ?? out.set(key, { version: 1, tiles: {} }).get(key)!).tiles[k] = t;
  }
  return out;
}

/** Reads tiles out of their packs. A pack is asked for once; the last few are kept, since the tiles beside one another share it. */
export class TilePackReader {
  private readonly packs = new Map<string, Promise<TilePack>>();
  constructor(private readonly side: number, private readonly fetchJson: (file: string) => Promise<unknown>, private readonly keep = 4) {}
  async tile(key: string): Promise<unknown> {
    const id = packKeyOf(key, this.side);
    let pack = this.packs.get(id);
    if (!pack) {
      pack = this.fetchJson(`pack-${id}.json`) as Promise<TilePack>;
      pack.catch(() => { if (this.packs.get(id) === pack) this.packs.delete(id); });
    }
    this.packs.delete(id); this.packs.set(id, pack);
    for (const old of this.packs.keys()) { if (this.packs.size <= this.keep) break; this.packs.delete(old); }
    const t = (await pack).tiles[key];
    if (t === undefined) throw new Error(`no tile ${key} in pack ${id}`);
    return t;
  }
}
