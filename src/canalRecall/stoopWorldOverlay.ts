/**
 * `?stoops=1` on the world-v1 path (lane canal-stoops round 5). The game's default buildings come from compiled world-v1
 * cells whose features were decorated at compile time; the compile ran with the flag off, so the panorama stoop reads were
 * stripped (houseSpec/decorate.ts houseSpecEnricher), and the page never runs the tile enricher on a world tile
 * (buildingTilesBrowser.ts). Browser frames at the three depth poses drew no stoop while the Node harness, which reads
 * building tiles through the enricher, did.
 *
 * With the flag this fetches the house-spec tile beside each world tile and stamps what withHouseSpec would have stamped
 * from a stoop read (decorate.ts stoopReadPatch: `specStoop` / `specNoStoop`) onto the baked styled copy. Those two
 * properties are read at mesh time only (threeBuildingFeatures.ts), so the copy meshes as the live tile path does. Off:
 * no overlay is set, nothing is fetched, every world feature is the same object as before.
 */
import { HOUSE_SPECS_DIR, HOUSE_SPECS_ZOOM, readJson, stoopReadPatch, type HouseSpecView } from './houseSpec/decorate.js';
import { stoopsOn } from './canalStoops.js';

type Feature = { type?: string; properties: Record<string, unknown>; geometry?: unknown };
/** Per world tile: the styled copy with the read stamped, or undefined when the pand has no read. */
export type WorldOverlay = (tile: { z: number; x: number; y: number }, signal?: AbortSignal) => Promise<((styled: Feature) => Feature | undefined) | undefined>;

/** The reads of one house-spec tile: pand id -> its view's stoop and stoop read, for pands with a read. */
export function stoopReadsOf(buildings: Record<string, { v?: Partial<HouseSpecView> }> | null | undefined): Map<string, Pick<HouseSpecView, 'stoop' | 'stoopRead'>> {
  const out = new Map<string, Pick<HouseSpecView, 'stoop' | 'stoopRead'>>();
  for (const [id, r] of Object.entries(buildings ?? {})) if (r?.v && r.v.stoopRead !== undefined) out.set(id, { stoop: r.v.stoop, stoopRead: r.v.stoopRead } as Pick<HouseSpecView, 'stoop' | 'stoopRead'>);
  return out;
}

/** The copy of `styled` a read stamps, or undefined (no read, or nothing to stamp). */
export function withStoopRead(styled: Feature, reads: ReadonlyMap<string, Pick<HouseSpecView, 'stoop' | 'stoopRead'>>): Feature | undefined {
  const read = reads.get(String(styled.properties?.id ?? ''));
  if (!read) return undefined;
  const patch = stoopReadPatch(read);
  if (!Object.keys(patch).length) return undefined;
  const p = { ...styled.properties };
  // A read replaces a compiled stated stoop or "no stoop" outright, as withHouseSpec's patch does.
  delete p.specStoop; delete p.specNoStoop;
  const view = p.houseSpec && typeof p.houseSpec === 'object' ? { ...(p.houseSpec as object), stoopRead: read.stoopRead } : p.houseSpec;
  return { ...styled, properties: { ...p, ...(view !== undefined ? { houseSpec: view } : {}), ...patch } };
}

/** The overlay for the streamer, or undefined with the flag off (or `?houseSpecs=0`, which the caller checks). */
export function stoopWorldOverlay(extractPath: string, fetchImpl: typeof fetch = (...a) => fetch(...a), dir: string = HOUSE_SPECS_DIR): WorldOverlay | undefined {
  if (!stoopsOn()) return undefined;
  const root = extractPath.replace(/\/$/, '');
  const tiles = new Map<string, Promise<Map<string, Pick<HouseSpecView, 'stoop' | 'stoopRead'>>>>();
  return async (tile, signal) => {
    if (tile.z !== HOUSE_SPECS_ZOOM) return undefined;
    const key = `${tile.x}/${tile.y}`;
    let reads = tiles.get(key);
    if (!reads) {
      reads = fetchImpl(`${root}/${dir}/${tile.z}/${key}.json.gz`, { signal })
        .then(async r => (r.ok ? stoopReadsOf(((await readJson(r)) as { buildings?: Record<string, { v?: Partial<HouseSpecView> }> })?.buildings) : new Map()))
        .catch(() => { tiles.delete(key); return new Map(); });
      tiles.set(key, reads);
    }
    const got = await reads;
    return got.size ? (styled: Feature) => withStoopRead(styled, got) : undefined;
  };
}
