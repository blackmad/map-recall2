/**
 * Tiles served a few to a file. The site's host takes 20,000 files (2026-12-25: a deploy was refused over it) and several
 * sets are hundreds of small gzipped tiles. The single tiles stay in the repository, because every builder and audit reads
 * those; firebase.json keeps them off the site, and the game reads the bundles that scripts/hosting/bundle-tiles.ts makes
 * from them (`npm run tiles:bundle`; `npm run check:tile-bundles` fails when they differ). Pure but for the fetch.
 */
export interface TileSet {
  /** Folder of the set under the Amsterdam extract; its bundles are in `<dir>/bundles/`. */ dir: string;
  /** Folder of the single tiles under `dir`. */ tiles: string;
  /** Tiles along a bundle's side: small where a rider loads them, larger for a page that shows a whole district. */ side: number;
}
export const TILE_SETS = {
  streetFurniture: { dir: 'street-furniture', tiles: 'tiles', side: 2 },
  trees: { dir: 'municipal-trees', tiles: 'tiles', side: 2 },
  coveragePands: { dir: 'coverage-v1', tiles: 'pands', side: 4 },
} as const satisfies Record<string, TileSet>;

/** A bundle's text: a line per tile, its `z/x/y`, a tab and its JSON. Lines, so that asking for one tile parses one tile and not its neighbours. */
export const bundleText = (tiles: Iterable<readonly [key: string, json: string]>): string => [...tiles].map(([k, json]) => `${k}\t${json}\n`).join('');
export const bundleTiles = (text: string): Map<string, string> => new Map(text.split('\n').filter(Boolean).map(l => { const t = l.indexOf('\t'); return [l.slice(0, t), l.slice(t + 1)]; }));

/** The bundle a tile `z/x/y` is in, as its file name. */
export function bundleFileOf(key: string, side: number): string {
  const [z, x, y] = key.split('/').map(Number);
  return `${z}-${Math.floor(x / side)}-${Math.floor(y / side)}.txt.gz`;
}

/** `z/x/y` of a tile's file, named `z-x-y.json.gz` or `z/x/y.json.gz`. */
export const tileKeyOf = (file: string): string => file.replace(/\.json\.gz$/, '').replace(/-/g, '/');

/** Text that may arrive gzipped or already unpacked by the server. */
async function gzText(response: Response): Promise<string> {
  const bytes = new Uint8Array(await response.arrayBuffer());
  return bytes[0] === 0x1f && bytes[1] === 0x8b
    ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
    : new TextDecoder().decode(bytes);
}

/**
 * Reads single tiles out of a set's bundles. Neighbours ask for the same bundle at about the same time, so the last few are
 * kept; a failed one is asked for again. Every call parses its own copy, so a caller may change it.
 */
export class TileBundleReader {
  private readonly bundles = new Map<string, Promise<Map<string, string>>>();
  constructor(private readonly root: URL | string, private readonly set: TileSet, private readonly keep = 4, private readonly get: (url: string) => Promise<Response> = url => fetch(url)) {}
  async tile(key: string): Promise<unknown> {
    const file = bundleFileOf(key, this.set.side);
    const bundle = this.bundles.get(file) ?? this.load(file);
    this.bundles.delete(file); this.bundles.set(file, bundle);
    for (const old of this.bundles.keys()) { if (this.bundles.size <= this.keep) break; this.bundles.delete(old); }
    const tile = (await bundle).get(key);
    if (tile === undefined) throw new Error(`no tile ${key} in ${this.set.dir}/bundles/${file}`);
    return JSON.parse(tile);
  }
  private load(file: string): Promise<Map<string, string>> {
    const p = this.get(`${this.root}bundles/${file}`).then(r => { if (!r.ok) throw new Error(`${this.set.dir}/bundles/${file}: ${r.status}`); return gzText(r).then(bundleTiles); });
    p.catch(() => { if (this.bundles.get(file) === p) this.bundles.delete(file); });
    return p;
  }
}
