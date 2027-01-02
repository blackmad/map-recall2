/**
 * Browser/worker client for `world-v1` (the default world since 2026-11-01; `?world=live` is the tile path). v1 is tile-preserving: the streamer still
 * plans z14 tiles exactly as the default path does, and asks this client for a tile's buildings, which it
 * assembles from the cells that hold them (index.json `tileCells`), in the tile's own order (`ordinal`).
 * So the resident set, its order, the chunk groups and their context are the default path's, and the
 * chunk arrays are identical; what goes away is the GeoJSON parse, the clones, dropNestedDuplicates, the
 * facts/roof-facts tile fetches and the decorator chain on the main thread.
 *
 * Off the main thread (lane L4, 2026-10-30): with a worker (`WorldCellWorkerHost` in the three.js building
 * worker), the fetch, the gzip inflate, the decode and the decoded-cell cache live in the worker, and the main
 * thread receives a tile's styled features in batches of `WORLD_BATCH` buildings, each its own small task,
 * so no cell is ever one long main-thread task. Without a worker (Node, a worker that failed) it all runs here.
 */
import { decodeCell, decodeGlobalStrings, decodeShellCell, cellGlobalRef, GLOBAL_STRINGS_FILE, inflateCell, type GlobalStrings, rawFeature, styledFeature, WORLD_FORMAT_VERSIONS, type Cell, type Props, type Geometry } from './cellFormat.js';
import { splitIntoTiles } from '../ownGround/cellTiles.js';
import { writeSpans, type IndexSpan } from '../rendererShared/tiledGeometry.js';
import { farCellArrays, shellOrigin, type FarCellArrays } from './shellMesh.js';
import { boundingSphereOf } from '../geometryBounds.js';
import { bakedCellArrays, bakedRecordArrays, type BakedCellArrays, type BakedRecordArrays } from './bakedCellArrays.js';
import { frecCurrent, type CrownEntry, type FacadeRecordSet } from './facadeStreams.js';
import { FACADE_RECORD_VERSION } from '../look/facadeRecord.js';
import { CellQueue, affinity, cellCentre, rankCells } from '../engine/worldStreamer.js';
import { activeViewPriority, viewRank } from '../engine/viewPriority.js';
import { aheadRank } from '../streamingLookAhead.js';
import { cellBounds, parseCellKey } from './cellGrid.js';
import { poolWorkerUrl, sharedWorkerPool, type WorkerPool } from '../engine/workerPool.js';
import { isTouchPointer } from '../engine/startSettle.js';
import type { LngLat } from '../streamingLookAhead.js';
import { flatTablesOn } from '../engine/flatTables.js';
import { packOutlines, type PackedOutlines, unpackOutlines } from './packedGeometry.js';

/** The cell rank under view priority (engine/viewPriority.ts), or null: rank from the rider. */
function viewCellRank(): ((key: string) => number) | null {
  const p = activeViewPriority();
  return p ? (key: string) => viewRank(cellBounds(...parseCellKey(key)), p.view) : null;
}

/** `shells` and a cell's `far` / `shell` (gzip bytes of far/<key>.bin, shells/<key>.bin): a `world:compile --shell` index (format-6 shell files, lane R2-B #229). */
export type WorldIndex = { version: 1; format: number; compiler: string; tileCells: Record<string, string[]>; cells: Record<string, { gzBytes: number; buildings: number; sha256: string; far?: number; shell?: number; /** F1: the record shell's gzip bytes (`world:compile --facade-records`). */ facade?: number }>; shells?: { format: number; look: string; shel: boolean; far: boolean; records?: boolean; recordVersion?: number; /** world/shellLayers.ts shellLayerHash() of the compile (lane R4-A #243); absent: shells predate the check. */ layers?: string } };
/** A far cell decoded and extruded (world/shellMesh.ts farCellArrays), with the bytes fetched. */
/** `spans`: the index in `FAR_SPAN_GRID`² blocks, so that only the run on screen is drawn (rendererShared/tiledGeometry.ts). */
export type FarCell = FarCellArrays & { key: string; gzBytes: number; spans: IndexSpan[] };
/** Blocks of 125 m. Over the nine cells round each of four squares, 1-34 % of the prisms are on screen and 3-39 % are drawn. */
export const FAR_SPAN_GRID = 8;
/** A baked coarse cell (SHEL, lane R4-A #243) decoded in the worker: per-building contiguous ranges named by building id. */
/** Set by the worker (placeShell): the positions already stand in metres from ORIGIN, and their bounding sphere. */
export type PlacedShell = { placed?: boolean; sphere?: { center: [number, number, number]; radius: number } };
export type ShellCellData = BakedCellArrays & PlacedShell & { key: string; gzBytes: number };
/** A record shell (F1, `world-v1/facade/<key>.bin`): the level 3 mesh as uploaded, the cell's facade records and crowns. */
export type RecordShellCellData = BakedRecordArrays & PlacedShell & { key: string; gzBytes: number; records: FacadeRecordSet; crowns: CrownEntry[] };
/** The record shell directory beside `shells/` (written by `world:compile --facade-records`). */
export const FACADE_SHELL_DIR = 'facade';
export type WorldFeature = { type: 'Feature'; properties: Props; geometry: Geometry };
export type WorldTile = { features: WorldFeature[]; styled: Map<WorldFeature, WorldFeature> };

/**
 * The compiled cells are the default world since 2026-11-01 (P2 gate: the styled building set is structurally
 * equal and the frame pixel-identical to the live tile path at the five A/B spots). `?world=live` (also `0`,
 * `off`, `tiles`) asks for the live GeoJSON tile path, the P5 dev fallback; `?world=v1` still spells the default.
 * `?rowFront=1` also asks for the live path (its records decorate live tiles only).
 * A city without published cells falls back to its tiles whatever the flag says (buildingTilesBrowser probeWorld).
 */
export function worldV1Enabled(search: string = typeof location !== 'undefined' ? location.search : ''): boolean {
  try {
    const params = new URLSearchParams(search), asked = params.get('world');
    // Lane 1 row fronts (`?rowFront=1`): the compiled cells were decorated without them, so the flag draws from the live
    // tiles, which the main thread decorates with the records (houseLine/rowFront.ts); `?world=v1` still forces the cells.
    // Since the round-1 install the cells bake the published rows (scripts/world/pipeline.ts), so `?rowFront=0` (every row
    // off) also draws from the live tiles, which the main thread decorates without them.
    if ((params.get('rowFront') === '1' || params.get('rowFront') === '0') && asked !== 'v1') return false;
    // Design units (`?designUnits=1`, designUnits/draw.ts): the cells bake no segments, so the flag draws the live tiles.
    if (params.get('designUnits') === '1' && asked !== 'v1') return false;
    // Post-war terraces (`?terraceRows=1`, terraceRows.ts): the cells bake no row seeds, so the flag draws the live tiles.
    if (params.get('terraceRows') === '1' && asked !== 'v1') return false;
    // Roof edges (roofs/roofEdge.ts): the rebuilt cells bake the dark coping; `?roofEdge=0` forces live tiles to draw old lips.
    if (params.get('roofEdge') === '0' && asked !== 'v1') return false;
    // The centrum look (`?centrumLook=1`, centrumLook/flag.ts): the cells bake no look records, so the flag draws the live tiles.
    if (params.get('centrumLook') === '1' && asked !== 'v1') return false;
    return !(asked === 'live' || asked === '0' || asked === 'off' || asked === 'tiles');
  } catch { return true; }
}

/** Parse and check index.json; null when it is not a world-v1 index (a host answering with the app page). */
export function readWorldIndex(value: unknown): WorldIndex | null {
  const v = value as Partial<WorldIndex> | null;
  if (!v || v.version !== 1 || !WORLD_FORMAT_VERSIONS.includes(v.format as number) || !v.tileCells || typeof v.tileCells !== 'object' || !v.cells || typeof v.cells !== 'object') return null;
  return v as WorldIndex;
}

/** Decoded cells kept for neighbouring tiles; a z14 tile spans ~2x2 cells, and the streamer holds 9-12 tiles. */
export const WORLD_CELL_CACHE = 24;
/** Decoded cells per worker when a pool shares them by affinity (engine/worldStreamer.ts): the pool holds about 36. */
export const worldCellCachePerWorker = (workers: number, resident = WORLD_RESIDENT_CELLS): number => Math.max(4, Math.ceil(resident / Math.max(1, workers)));
/** Buildings per worker message: a batch is one main-thread task (structured-clone deserialise + adopt). */
export const WORLD_BATCH = 400;

/** Fetch + inflate + decode with an LRU of decoded cells; runs in the worker or, as a fallback, on the main thread. */
export class WorldCellReader {
  private readonly cells = new Map<string, Promise<Cell>>();
  /** Per cell, ms: `decodeMs` is the synchronous decode (one task in whichever thread runs it); `inflateMs` is the
   *  wall time of the gzip inflate, which awaits a stream and so also counts whatever else ran meanwhile (the 1.2 s
   *  "decodes" of the first A/B, 2026-10-30, were this wall time during page start, not decode work). */
  readonly decodeMs = new Map<string, number>();
  readonly inflateMs = new Map<string, number>();
  /** world-v1/strings.bin (format v4's shared string table): fetched once, on the first cell that needs it. */
  private globals: Promise<GlobalStrings> | null = null;
  constructor(private readonly baseUrl: string, private readonly fetcher: typeof fetch = (...a) => fetch(...a), private readonly capacity = WORLD_CELL_CACHE) {}

  /** Not tied to one cell's abort signal: every cell of the page shares it. A failure is not cached. */
  private sharedStrings(): Promise<GlobalStrings> {
    this.globals ??= (async () => {
      const response = await this.fetcher(`${this.baseUrl.replace(/\/$/, '')}/world-v1/${GLOBAL_STRINGS_FILE}`);
      if (!response.ok) throw Error(`world strings: HTTP ${response.status}`);
      return decodeGlobalStrings(await inflateCell(new Uint8Array(await response.arrayBuffer())));
    })();
    this.globals.catch(() => { this.globals = null; });
    return this.globals;
  }

  cell(key: string, signal?: AbortSignal): Promise<Cell> {
    let hit = this.cells.get(key);
    if (hit) { this.cells.delete(key); this.cells.set(key, hit); return hit; }
    hit = (async () => {
      const response = await this.fetcher(`${this.baseUrl.replace(/\/$/, '')}/world-v1/cells/${key}.bin`, { signal });
      if (!response.ok) throw Error(`world cell ${key}: HTTP ${response.status}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      const t0 = performance.now();
      const inflated = await inflateCell(bytes);
      const ref = cellGlobalRef(inflated), globals = ref ? await this.sharedStrings() : undefined;
      const t1 = performance.now();
      const cell = decodeCell(inflated, `world cell ${key}`, globals);
      this.inflateMs.set(key, t1 - t0);
      this.decodeMs.set(key, performance.now() - t1);
      return cell;
    })();
    // A failed or aborted fetch must not stay cached.
    hit.catch(() => { if (this.cells.get(key) === hit) this.cells.delete(key); });
    this.cells.set(key, hit);
    while (this.cells.size > this.capacity) this.cells.delete(this.cells.keys().next().value as string);
    return hit;
  }

  /** world-v1/far/<key>.bin (SHL1 prisms) fetched, decoded and extruded; not cached (the far tier holds the meshes). */
  async far(key: string, signal?: AbortSignal): Promise<FarCell> {
    const response = await this.fetcher(`${this.baseUrl.replace(/\/$/, '')}/world-v1/far/${key}.bin`, { signal });
    if (!response.ok) throw Error(`world far ${key}: HTTP ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const shell = decodeShellCell(await inflateCell(bytes), `world far ${key}`);
    const far = farCellArrays(shell.far ?? []), tiles = splitIntoTiles(far.positions, far.indices, FAR_SPAN_GRID);
    return { key, gzBytes: bytes.length, ...far, spans: tiles ? writeSpans(tiles, FAR_SPAN_GRID, far.indices) : [] };
  }

  /**
   * `<shellBase>/shells/<key>.bin` (SHEL, lane R4-A #243) fetched and decoded, its vertices regrouped per building
   * (bakedCellArrays) and each range named by the building's id from the cell's FOOT (the decoded-cell cache when it
   * holds the cell; otherwise read once and not cached, so the streamer's cells keep their places). Not cached: the
   * baked layer holds the meshes.
   */
  async shell(key: string, shellBase: string, signal?: AbortSignal, exact = false, compact = false): Promise<ShellCellData> {
    const response = await this.fetcher(`${shellBase.replace(/\/$/, '')}/shells/${key}.bin`, { signal });
    if (!response.ok) throw Error(`world shell ${key}: HTTP ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const decoded = decodeShellCell(await inflateCell(bytes), `world shell ${key}`);
    if (!decoded.shel) throw Error(`world shell ${key}: no SHEL stream`);
    const cell = await (this.cells.get(key) ?? this.cellUncached(key, signal));
    return { key, gzBytes: bytes.length, ...bakedCellArrays(decoded.shel, cell.buildings.map(b => b.id), !exact, compact) };
  }
  /**
   * `<shellBase>/facade/<key>.bin` (F1 #380): SHEL level 3 + FREC + CROW, regrouped per building like `shell`. Throws on a
   * missing file or a record version this build does not read: the caller then draws the legacy shell (design §2.2).
   */
  async recordShell(key: string, shellBase: string, signal?: AbortSignal, exact = false): Promise<RecordShellCellData> {
    const response = await this.fetcher(`${shellBase.replace(/\/$/, '')}/${FACADE_SHELL_DIR}/${key}.bin`, { signal });
    if (!response.ok) throw Error(`world record shell ${key}: HTTP ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const decoded = decodeShellCell(await inflateCell(bytes), `world record shell ${key}`);
    if (!decoded.rshel || !decoded.records) throw Error(`world record shell ${key}: no SHEL level 3 or FREC stream`);
    if (!frecCurrent(decoded.records)) throw Error(`world record shell ${key}: record version ${decoded.records.version}`);
    const cell = await (this.cells.get(key) ?? this.cellUncached(key, signal));
    return { key, gzBytes: bytes.length, ...bakedRecordArrays(decoded.rshel, cell.buildings.map(b => b.id), !exact), records: decoded.records, crowns: decoded.crowns ?? [] };
  }
  /** The record shell, or (missing file, stale record version) the legacy shell; an abort still rejects. */
  async recordOrShell(key: string, shellBase: string, signal?: AbortSignal, exact = false, compact = false): Promise<ShellCellData | RecordShellCellData> {
    try { return await this.recordShell(key, shellBase, signal, exact); } catch (error) {
      if (signal?.aborted || (error as { name?: string })?.name === 'AbortError') throw error;
      console.warn(`${error instanceof Error ? error.message : error}; legacy shell`);
      return this.shell(key, shellBase, signal, exact, compact);
    }
  }
  private async cellUncached(key: string, signal?: AbortSignal): Promise<Cell> {
    const response = await this.fetcher(`${this.baseUrl.replace(/\/$/, '')}/world-v1/cells/${key}.bin`, { signal });
    if (!response.ok) throw Error(`world cell ${key}: HTTP ${response.status}`);
    const inflated = await inflateCell(new Uint8Array(await response.arrayBuffer()));
    const ref = cellGlobalRef(inflated), globals = ref ? await this.sharedStrings() : undefined;
    return decodeCell(inflated, `world cell ${key}`, globals);
  }

  /** Give decoded cells back (the streamer's residency budget). */
  evict(keys: readonly string[]): void { for (const k of keys) this.cells.delete(k); }
  get residentCells(): number { return this.cells.size; }

  /** One cell's buildings of one tile, with their ordinals in the tile (a worker's share of a tile). */
  async cellTile(cellKey: string, tileKey: string, signal?: AbortSignal): Promise<{ ordinals: number[]; raw: WorldFeature[]; styled: (Props | null)[] }> {
    const cell = await this.cell(cellKey, signal), ordinals: number[] = [], raw: WorldFeature[] = [], styled: (Props | null)[] = [];
    for (const b of cell.buildings) {
      if (b.tile !== tileKey) continue;
      const r = rawFeature(b), st = styledFeature(b, r);
      ordinals.push(b.ordinal); raw.push(r); styled.push(st !== r ? st.properties : null);
    }
    return { ordinals, raw, styled };
  }

  /** A z14 tile's buildings from these cells, in the default path's adopted order, with the baked styled copy of each. */
  async tile(tileKey: string, keys: readonly string[], signal?: AbortSignal): Promise<WorldTile> {
    const cells = await Promise.all(keys.map(k => this.cell(k, signal)));
    const picked: { ordinal: number; raw: WorldFeature; styled: WorldFeature }[] = [];
    for (const cell of cells) for (const b of cell.buildings) {
      if (b.tile !== tileKey) continue;
      const raw = rawFeature(b);
      picked.push({ ordinal: b.ordinal, raw, styled: styledFeature(b, raw) });
    }
    picked.sort((a, b) => a.ordinal - b.ordinal);
    for (let i = 1; i < picked.length; i++) if (picked[i].ordinal === picked[i - 1].ordinal) throw Error(`world tile ${tileKey}: ordinal ${picked[i].ordinal} twice`);
    const styled = new Map<WorldFeature, WorldFeature>();
    for (const p of picked) styled.set(p.raw, p.styled);
    return { features: picked.map(p => p.raw), styled };
  }
}

// --- worker protocol -----------------------------------------------------------------------------------------
// The main thread asks a worker for one cell's share of one tile (`tile` set), or to read a cell ahead of need
// (`tile` null: prefetch, the streamer's queue), or to drop cells (`world-evict`). A tile spread over several
// cells is read by several workers at once and merged here by ordinal.
type CellRequest = { kind: 'world-cell'; id: number; baseUrl: string; cell: string; tile: string | null; cache: number; /** Outlines as plain numbers (packedGeometry.ts). */ packed?: boolean };
type AbortRequest = { kind: 'world-abort'; id: number };
type EvictRequest = { kind: 'world-evict'; cells: string[] };
/** A far cell (lane R2-B #229): fetched, decoded and extruded in the worker, its buffers transferred. */
type FarRequest = { kind: 'world-far'; id: number; baseUrl: string; cell: string };
/** A baked coarse cell (lane R4-A #243): SHEL fetched from `shellBase`, decoded and regrouped in the worker, its buffers transferred. */
/** `exact`: positions in Float32 metres at the SHEL's own unit (a cell the detail tier swaps over), else Int16 decimetres. */
/** `compact` (lane R4-I #253): the smaller GPU layout (bakedCellArrays `compact`); absent under `?bakedBytes=0`. */
/** `records` (F1 #380, `?shaderFacades=1`): the record shell (`facade/<cell>.bin`), the legacy shell when that fails. */
type ShellRequest = { kind: 'world-shell'; id: number; baseUrl: string; shellBase: string; cell: string; exact?: boolean; compact?: boolean; records?: boolean };
export type WorldRequest = CellRequest | AbortRequest | EvictRequest | FarRequest | ShellRequest;
/** A batch of one cell's share of a tile. Runtime cells: `styled[i]` null (the feature is its own styled copy). */
type Batch = { kind: 'world-batch'; id: number; ordinals: number[]; raw: WorldFeature[]; styled: (Props | null)[]; /** The outlines of `raw`, whose own are then null. */ outlines?: PackedOutlines };
type Done = { kind: 'world-done'; id: number; count: number; decodeMs: Record<string, number>; inflateMs: Record<string, number> };
type Failed = { kind: 'world-error'; id: number; message: string };
type FarDone = { kind: 'world-far'; id: number; far: FarCell };
type ShellDone = { kind: 'world-shell'; id: number; shell: ShellCellData | RecordShellCellData };
export type WorldReply = Batch | Done | Failed | FarDone | ShellDone;
const REQUEST_KINDS = new Set(['world-cell', 'world-abort', 'world-evict', 'world-far', 'world-shell']);
/** The buffers a shell reply transfers. */
export const shellTransfer = (s: ShellCellData | RecordShellCellData): ArrayBuffer[] => ('walls' in s
  ? [s.positions.buffer, s.walls.buffer, s.recs.buffer, s.wallKinds.buffer, s.indices.buffer, s.runs.buffer, s.records.bytes.buffer]
  : [s.positions.buffer, s.uvs.buffer, s.layers.buffer, s.tints.buffer, s.accents.buffer, s.indices.buffer, s.runs.buffer, ...(s.thin ? [s.thin.buffer] : [])]) as ArrayBuffer[];
/**
 * The per-vertex arithmetic of a baked cell's install, in the worker (2026-12-22: 170 of 254 ms of installs on the main
 * thread): a cell at the exact unit is moved to metres from ORIGIN (`placed`, bakedCoarse.ts installNow says why), and
 * its bounding sphere is measured on the positions as they leave.
 */
export function placeShell(shell: ShellCellData | RecordShellCellData): void {
  const p = shell.positions;
  if (p instanceof Float32Array && shell.positionUnit === 1) {
    const [i, j] = parseCellKey(shell.key), [ox, oy] = shellOrigin(i, j);
    for (let k = 0; k < p.length; k += 3) { p[k] += ox; p[k + 1] += oy; }
    shell.placed = true;
  }
  if (p.length) shell.sphere = boundingSphereOf(p);
}
export const isRecordShell = (s: ShellCellData | RecordShellCellData): s is RecordShellCellData => 'walls' in s;
export const isWorldRequest = (data: unknown): data is WorldRequest => !!data && typeof data === 'object' && REQUEST_KINDS.has(String((data as { kind?: unknown }).kind));
export const isWorldReply = (data: unknown): data is WorldReply => !!data && typeof data === 'object' && typeof (data as { kind?: unknown }).kind === 'string' && String((data as { kind: string }).kind).startsWith('world-');

/** Worker side: answers cell requests from a reader whose decoded-cell cache lives in the worker. */
export class WorldCellWorkerHost {
  private reader: WorldCellReader | null = null;
  private readonly aborts = new Map<number, AbortController>();
  constructor(private readonly post: (reply: WorldReply, transfer?: Transferable[]) => void) {}
  handle(request: WorldRequest): void {
    if (request.kind === 'world-abort') { this.aborts.get(request.id)?.abort(); this.aborts.delete(request.id); return; }
    if (request.kind === 'world-evict') { this.reader?.evict(request.cells); return; }
    if (request.kind === 'world-far') { void this.answerFar(request); return; }
    if (request.kind === 'world-shell') { void this.answerShell(request); return; }
    void this.answer(request);
  }
  private async answerShell({ id, baseUrl, shellBase, cell, exact, compact, records }: ShellRequest): Promise<void> {
    const controller = new AbortController();
    this.aborts.set(id, controller);
    try {
      this.reader ??= new WorldCellReader(baseUrl);
      const reader = this.reader;
      const shell = records ? await reader.recordOrShell(cell, shellBase, controller.signal, exact, compact) : await reader.shell(cell, shellBase, controller.signal, exact, compact);
      if (controller.signal.aborted) return;
      placeShell(shell);
      this.post({ kind: 'world-shell', id, shell }, shellTransfer(shell));
    } catch (error) {
      if (!controller.signal.aborted) this.post({ kind: 'world-error', id, message: error instanceof Error ? error.message : String(error) });
    } finally { this.aborts.delete(id); }
  }
  private async answerFar({ id, baseUrl, cell }: FarRequest): Promise<void> {
    const controller = new AbortController();
    this.aborts.set(id, controller);
    try {
      this.reader ??= new WorldCellReader(baseUrl);
      const far = await this.reader.far(cell, controller.signal);
      if (controller.signal.aborted) return;
      this.post({ kind: 'world-far', id, far }, [far.positions.buffer, far.layers.buffer, far.tints.buffer, far.indices.buffer] as ArrayBuffer[]);
    } catch (error) {
      if (!controller.signal.aborted) this.post({ kind: 'world-error', id, message: error instanceof Error ? error.message : String(error) });
    } finally { this.aborts.delete(id); }
  }
  private async answer({ id, baseUrl, cell, tile, cache, packed }: CellRequest): Promise<void> {
    const controller = new AbortController();
    this.aborts.set(id, controller);
    try {
      this.reader ??= new WorldCellReader(baseUrl, undefined, cache);
      let count = 0;
      if (tile === null) await this.reader.cell(cell, controller.signal);
      else {
        const share = await this.reader.cellTile(cell, tile, controller.signal);
        if (controller.signal.aborted) return;
        count = share.raw.length;
        for (let i = 0; i < count; i += WORLD_BATCH) {
          const raw = share.raw.slice(i, i + WORLD_BATCH), outlines = packed ? packOutlines(raw.map(f => f.geometry)) : null;
          const batch: Batch = { kind: 'world-batch', id, ordinals: share.ordinals.slice(i, i + WORLD_BATCH), raw, styled: share.styled.slice(i, i + WORLD_BATCH) };
          if (!outlines) this.post(batch);
          else this.post({ ...batch, raw: raw.map(f => ({ ...f, geometry: null as unknown as Geometry })), outlines }, [outlines.numbers.buffer, outlines.shape.buffer, outlines.at.buffer] as ArrayBuffer[]);
        }
      }
      if (controller.signal.aborted) return;
      const d = this.reader.decodeMs.get(cell), f = this.reader.inflateMs.get(cell);
      this.post({ kind: 'world-done', id, count, decodeMs: d === undefined ? {} : { [cell]: d }, inflateMs: f === undefined ? {} : { [cell]: f } });
    } catch (error) {
      if (!controller.signal.aborted) this.post({ kind: 'world-error', id, message: error instanceof Error ? error.message : String(error) });
    } finally { this.aborts.delete(id); }
  }
}

/** The three.js building worker bundle next to this script, which also reads world cells. */
export const WORLD_WORKER_URL = typeof document !== 'undefined' ? poolWorkerUrl((document.currentScript as HTMLScriptElement | null)?.src ?? '') : '';

type Share = { ordinals: number[]; raw: WorldFeature[]; styled: (Props | null)[] };
type Pending = { cell: string; tile: string | null; worker: number; share: Share; resolve: (s: Share) => void; reject: (e: Error) => void };

/** Resident decoded cells kept across the pool (the streamer evicts above this, off-plan and furthest first). */
export const WORLD_RESIDENT_CELLS = 36;
/** The resident-cell budget, or `?worldCells=N` (4..256) for the heap sweep of issue #136. */
export function worldResidentCells(search: string = typeof location !== 'undefined' ? location.search : ''): number {
  try { const n = Number(new URLSearchParams(search).get('worldCells')); if (Number.isInteger(n) && n >= 4 && n <= 256) return n; } catch { /* no location */ }
  return WORLD_RESIDENT_CELLS;
}

/** How long the workers must have had nothing to read before they drop their cells. */
export const CELL_REST_MS = 2500;
/** `?cellRest=0|1`; without it, touch devices only. */
export function cellRestFlag(search: string = typeof location !== 'undefined' ? location.search : '', touch = isTouchPointer()): boolean {
  const raw = new URLSearchParams(search).get('cellRest');
  return raw === '0' ? false : raw === '1' ? true : touch;
}

/** One cell's share of a z14 tile: tile ordinals, raw features and the baked styled copy (null: the raw is styled). */
export type TilePart = { ordinals: number[]; raw: WorldFeature[]; styled: (WorldFeature | null)[] };
/** A tile from its parts, in ordinal order (the default path's adopted order); throws on an ordinal held twice. */
export function assembleTile(tileKey: string, parts: Iterable<TilePart>): WorldTile {
  const picked: { ordinal: number; raw: WorldFeature; styled: WorldFeature | null }[] = [];
  for (const p of parts) p.raw.forEach((raw, i) => picked.push({ ordinal: p.ordinals[i], raw, styled: p.styled[i] }));
  picked.sort((a, b) => a.ordinal - b.ordinal);
  for (let i = 1; i < picked.length; i++) if (picked[i].ordinal === picked[i - 1].ordinal) throw Error(`world tile ${tileKey}: ordinal ${picked[i].ordinal} twice`);
  const styled = new Map<WorldFeature, WorldFeature>();
  for (const p of picked) styled.set(p.raw, p.styled ?? p.raw);
  return { features: picked.map(p => p.raw), styled };
}

export class WorldCellClient {
  private readonly reader: WorldCellReader;
  /** The page's worker pool (engine/workerPool.ts), shared with chunk builds and relief decodes; null: main thread. */
  private pool: WorkerPool | null;
  private unsubscribe: (() => void) | null = null;
  /** One copy of each property string value received from the workers (see `internStrings`). */
  private readonly interned: InternTable = new Map();
  private nextId = 1;
  private readonly pending = new Map<number, Pending>();
  private readonly pendingFar = new Map<number, { resolve: (f: FarCell) => void; reject: (e: Error) => void }>();
  private readonly pendingShell = new Map<number, { resolve: (s: ShellCellData | RecordShellCellData) => void; reject: (e: Error) => void }>();
  /** The one cell queue (engine/worldStreamer.ts): cells the planned tiles need, read ahead in rank order. */
  readonly queue: CellQueue;
  /** Per cell, ms (diagnostics: the `?world=v1` decode table), from whichever thread decoded it. */
  readonly decodeMs = new Map<string, number>();
  readonly inflateMs = new Map<string, number>();
  /** Main-thread cost of the cell replies: messages received and the longest one (deserialise + collect), ms. */
  messages = 0;
  longestMessageMs = 0;
  /** Where cells are decoded: 'worker', or 'main' (no pool, `?worldWorker=0`, or every worker failed). */
  get decodeThread(): 'worker' | 'main' { return this.pool?.live ? 'worker' : 'main'; }
  get workerCount(): number { return this.pool?.live ?? 0; }
  /** Resident decoded cells across the pool (`worldResidentCells`). */
  readonly residentBudget = worldResidentCells();

  /** `pool` undefined: the page's shared pool (started on first use); null: decode on the main thread. */
  constructor(readonly index: WorldIndex, private readonly baseUrl: string, fetcher: typeof fetch = (...a) => fetch(...a), pool?: WorkerPool | null) {
    this.reader = new WorldCellReader(baseUrl, fetcher, Math.min(WORLD_CELL_CACHE, worldResidentCells()));
    let off = false;
    try { off = typeof location !== 'undefined' && new URLSearchParams(location.search).get('worldWorker') === '0'; } catch { /* no location */ }
    this.pool = off ? null : pool === undefined ? sharedWorkerPool(WORLD_WORKER_URL) : pool;
    this.unsubscribe = this.pool?.subscribe(data => {
      if (!isWorldReply(data)) return false;
      const t0 = performance.now();
      this.receive(data);
      const ms = performance.now() - t0;
      this.messages++; if (ms > this.longestMessageMs) this.longestMessageMs = ms;
      return true;
    }, worker => this.workerFailed(worker)) ?? null;
    this.queue = new CellQueue(key => this.read(key, null).then(() => undefined), Math.max(2, (this.pool?.size ?? 0) * 2));
  }

  /** Absolute cell base for the workers (their own URL is the bundle's, not the page's). */
  private absoluteBase(): string {
    try { return new URL(this.baseUrl, typeof location !== 'undefined' ? location.href : undefined).href; } catch { return this.baseUrl; }
  }

  /**
   * On a touch device the workers drop their decoded cells once nothing has been asked for a while: 30 of the building
   * worker's 65 MB, 28 s into a phone-sized ride (2026-12-26). The page holds the buildings; a tile that needs such a
   * cell again reads it from the browser's cache. The queue still counts them as read, or it would read them all ahead
   * again. `?cellRest=0` keeps them.
   */
  private restTimer: ReturnType<typeof setTimeout> | null = null;
  /** Times the workers let go of their cells (diagnostics). */
  rests = 0;
  private readonly restOn = cellRestFlag();
  private restSoon(): void {
    if (!this.restOn) return;
    if (this.restTimer) clearTimeout(this.restTimer);
    this.restTimer = setTimeout(() => {
      this.restTimer = null;
      const pool = this.pool;
      if (!pool || this.pending.size || this.pendingFar.size || this.pendingShell.size || this.queue.queued || this.queue.running) return;
      const byWorker = new Map<number, string[]>();
      for (const k of this.queue.residentKeys) { const w = affinity(k, pool.size); let l = byWorker.get(w); if (!l) byWorker.set(w, l = []); l.push(k); }
      if (!byWorker.size) return;
      for (const [w, cells] of byWorker) pool.post(w, { kind: 'world-evict', cells } satisfies WorldRequest);
      this.rests++;
    }, CELL_REST_MS);
  }

  private receive(reply: WorldReply): void {
    this.restSoon();
    const far = this.pendingFar.get(reply.id);
    if (far) { this.pendingFar.delete(reply.id); if (reply.kind === 'world-far') far.resolve(reply.far); else if (reply.kind === 'world-error') far.reject(Error(reply.message)); return; }
    if (reply.kind === 'world-far') return;
    const shell = this.pendingShell.get(reply.id);
    if (shell) { this.pendingShell.delete(reply.id); if (reply.kind === 'world-shell') shell.resolve(reply.shell); else if (reply.kind === 'world-error') shell.reject(Error(reply.message)); return; }
    if (reply.kind === 'world-shell') return;
    const job = this.pending.get(reply.id);
    if (!job) return;
    if (reply.kind === 'world-batch') {
      job.share.ordinals.push(...reply.ordinals);
      if (reply.outlines) unpackOutlines(reply.outlines).forEach((g, i) => { reply.raw[i].geometry = g!; });
      // Structured clone gave every string value its own copy; the worker's decoded cells shared one per
      // string-table entry. Intern them again (#130).
      for (const f of reply.raw) { internStrings(f.properties, this.interned); job.share.raw.push(f); }
      for (const s of reply.styled) { if (s) internStrings(s, this.interned); job.share.styled.push(s); }
      return;
    }
    this.pending.delete(reply.id);
    if (reply.kind === 'world-error') { job.reject(Error(reply.message)); return; }
    for (const [k, v] of Object.entries(reply.decodeMs)) this.decodeMs.set(k, v);
    for (const [k, v] of Object.entries(reply.inflateMs)) this.inflateMs.set(k, v);
    if (job.share.raw.length !== reply.count) { job.reject(Error(`world cell ${job.cell}: ${job.share.raw.length} of ${reply.count} buildings arrived`)); return; }
    job.resolve(job.share);
  }

  /** A worker died: whatever was in flight there is redone on the main thread, as are its later cells. */
  private workerFailed(worker: number): void {
    console.warn(`world-v1: pool worker ${worker} failed; its cells decode on the main thread`);
    // Far cells in flight anywhere are dropped (they carry no worker index); the far tier asks again on its next plan.
    for (const [id, job] of this.pendingFar) { this.pendingFar.delete(id); job.reject(new DOMException('worker failed', 'AbortError')); }
    for (const [id, job] of this.pendingShell) { this.pendingShell.delete(id); job.reject(new DOMException('worker failed', 'AbortError')); }
    for (const [id, job] of this.pending) {
      if (job.worker !== worker) continue;
      this.pending.delete(id);
      (job.tile === null ? this.reader.cell(job.cell).then(() => ({ ordinals: [], raw: [], styled: [] })) : this.reader.cellTile(job.cell, job.tile)).then(job.resolve, job.reject);
    }
  }

  /** One cell's share of a tile (or, with `tile` null, just the cell read into its worker's cache). */
  private read(cell: string, tile: string | null, signal?: AbortSignal): Promise<Share> {
    const w = this.pool ? affinity(cell, this.pool.size) : -1;
    if (!this.pool || !this.pool.alive(w)) {
      return (tile === null ? this.reader.cell(cell, signal).then(() => ({ ordinals: [], raw: [], styled: [] })) : this.reader.cellTile(cell, tile, signal)).then(share => {
        const d = this.reader.decodeMs.get(cell), f = this.reader.inflateMs.get(cell);
        if (d !== undefined) this.decodeMs.set(cell, d); if (f !== undefined) this.inflateMs.set(cell, f);
        return share;
      });
    }
    const id = this.nextId++, pool = this.pool;
    return new Promise<Share>((resolve, reject) => {
      if (signal?.aborted) { reject(new DOMException('aborted', 'AbortError')); return; }
      this.pending.set(id, { cell, tile, worker: w, share: { ordinals: [], raw: [], styled: [] }, resolve, reject });
      signal?.addEventListener('abort', () => {
        if (!this.pending.delete(id)) return;
        pool.post(w, { kind: 'world-abort', id } satisfies WorldRequest);
        reject(new DOMException('aborted', 'AbortError'));
      }, { once: true });
      pool.post(w, { kind: 'world-cell', id, baseUrl: this.absoluteBase(), cell, tile, cache: worldCellCachePerWorker(pool.size, this.residentBudget), ...(flatTablesOn() ? { packed: true } : {}) } satisfies WorldRequest);
    });
  }

  /**
   * The streamer's plan: `tiles` in priority order (view, then look-ahead). Their cells are read ahead, in that
   * order, ranked by `aheadRank` from `rider` within it; resident cells above the budget that the plan no longer
   * needs are evicted, furthest first. `only` (the fetch ring, worldRing.ts) keeps just those cells of the tiles.
   */
  plan(tiles: readonly string[], rider: LngLat | null, direction: readonly [number, number] | null, only: ReadonlySet<string> | null = null): void {
    const planned: string[] = [];
    for (const t of tiles) for (const c of this.index.tileCells[t] ?? []) if (!only || only.has(c)) planned.push(c);
    const ranked = rankCells(planned, rider, direction, viewCellRank());
    this.queue.want(ranked);
    const evict = this.queue.evictions(this.residentBudget, rider, key => ranked.has(key));
    if (!evict.length) return;
    for (const k of evict) this.queue.forget(k);
    const pool = this.pool;
    if (pool) {
      const byWorker = new Map<number, string[]>();
      for (const k of evict) { const w = affinity(k, pool.size); let l = byWorker.get(w); if (!l) byWorker.set(w, l = []); l.push(k); }
      for (const [w, cells] of byWorker) if (!pool.post(w, { kind: 'world-evict', cells } satisfies WorldRequest)) this.reader.evict(cells);
    } else this.reader.evict(evict);
  }

  /** The view moved under view priority: re-rank the queued cells (by the screen, or from the rider again). */
  reprioritise(rider: LngLat | null, direction: readonly [number, number] | null): void {
    const view = viewCellRank();
    this.queue.rerank(view ?? (key => rider ? aheadRank(rider, cellCentre(key), direction) : 0));
  }

  /**
   * The parts of a z14 tile held in `cells` (a subset of its index cells, the fetch ring), one per cell. Parts in
   * `held` are returned as they are (the same feature objects), so a tile topped up with a further cell keeps every
   * building it already had; only the missing cells are read.
   */
  async tileParts(tileKey: string, cells: readonly string[], held: ReadonlyMap<string, TilePart> = new Map(), signal?: AbortSignal): Promise<Map<string, TilePart>> {
    const out = new Map<string, TilePart>(), missing: string[] = [];
    for (const c of cells) { const h = held.get(c); if (h) out.set(c, h); else missing.push(c); }
    const shares = await Promise.all(missing.map(k => this.read(k, tileKey, signal)));
    missing.forEach((k, i) => {
      this.queue.noteResident(k);
      const s = shares[i], styled: (WorldFeature | null)[] = s.raw.map((raw, n) => s.styled[n] ? { type: 'Feature', properties: s.styled[n]!, geometry: raw.geometry } : null);
      out.set(k, { ordinals: s.ordinals, raw: s.raw, styled });
    });
    return out;
  }

  /**
   * A z14 tile's buildings in the default path's adopted order, with the baked styled copy of each.
   * Empty when the index lists no cell for the tile (the tile 404s in the default path too).
   */
  async tile(tileKey: string, signal?: AbortSignal): Promise<WorldTile> {
    const keys = this.index.tileCells[tileKey] ?? [];
    if (!keys.length) return { features: [], styled: new Map() };
    if (!this.pool?.live) {
      const out = await this.reader.tile(tileKey, keys, signal);
      for (const k of keys) { const d = this.reader.decodeMs.get(k), i = this.reader.inflateMs.get(k); if (d !== undefined) this.decodeMs.set(k, d); if (i !== undefined) this.inflateMs.set(k, i); this.queue.noteResident(k); }
      return out;
    }
    const shares = await Promise.all(keys.map(k => this.read(k, tileKey, signal)));
    for (const k of keys) this.queue.noteResident(k);
    const picked: { ordinal: number; raw: WorldFeature; styled: Props | null }[] = [];
    for (const s of shares) s.raw.forEach((raw, i) => picked.push({ ordinal: s.ordinals[i], raw, styled: s.styled[i] }));
    picked.sort((a, b) => a.ordinal - b.ordinal);
    for (let i = 1; i < picked.length; i++) if (picked[i].ordinal === picked[i - 1].ordinal) throw Error(`world tile ${tileKey}: ordinal ${picked[i].ordinal} twice`);
    const styled = new Map<WorldFeature, WorldFeature>();
    for (const p of picked) styled.set(p.raw, p.styled ? { type: 'Feature', properties: p.styled, geometry: p.raw.geometry } : p.raw);
    return { features: picked.map(p => p.raw), styled };
  }

  /**
   * A far cell's prisms, extruded (the far tier, engine/farShells.ts): in the cell's affinity worker, transferred; on
   * the main thread without a pool. Rejects with an AbortError when `signal` aborts first.
   */
  far(cell: string, signal?: AbortSignal): Promise<FarCell> {
    const w = this.pool ? affinity(cell, this.pool.size) : -1;
    if (!this.pool || !this.pool.alive(w)) return this.reader.far(cell, signal);
    const id = this.nextId++, pool = this.pool;
    return new Promise<FarCell>((resolve, reject) => {
      if (signal?.aborted) { reject(new DOMException('aborted', 'AbortError')); return; }
      this.pendingFar.set(id, { resolve, reject });
      signal?.addEventListener('abort', () => {
        if (!this.pendingFar.delete(id)) return;
        pool.post(w, { kind: 'world-abort', id } satisfies WorldRequest);
        reject(new DOMException('aborted', 'AbortError'));
      }, { once: true });
      pool.post(w, { kind: 'world-far', id, baseUrl: this.absoluteBase(), cell } satisfies WorldRequest);
    });
  }
  /**
   * A baked coarse cell (engine/bakedCoarse.ts, lane R4-A #243): SHEL from `shellBase` (default: this client's world-v1
   * base) decoded and regrouped per building in the cell's affinity worker (whose cache usually holds the cell for its
   * building ids), transferred; on the main thread without a pool. Rejects with an AbortError when `signal` aborts first.
   */
  shell(cell: string, signal?: AbortSignal, shellBase?: string, exact = false, compact = false, records = false): Promise<ShellCellData | RecordShellCellData> {
    const base = shellBase ?? `${this.absoluteBase().replace(/\/$/, '')}/world-v1`;
    const w = this.pool ? affinity(cell, this.pool.size) : -1;
    if (!this.pool || !this.pool.alive(w)) return records ? this.reader.recordOrShell(cell, base, signal, exact, compact) : this.reader.shell(cell, base, signal, exact, compact);
    const id = this.nextId++, pool = this.pool;
    return new Promise<ShellCellData | RecordShellCellData>((resolve, reject) => {
      if (signal?.aborted) { reject(new DOMException('aborted', 'AbortError')); return; }
      this.pendingShell.set(id, { resolve, reject });
      signal?.addEventListener('abort', () => {
        if (!this.pendingShell.delete(id)) return;
        pool.post(w, { kind: 'world-abort', id } satisfies WorldRequest);
        reject(new DOMException('aborted', 'AbortError'));
      }, { once: true });
      pool.post(w, { kind: 'world-shell', id, baseUrl: this.absoluteBase(), shellBase: base, cell, ...(exact ? { exact } : {}), ...(compact ? { compact } : {}), ...(records ? { records } : {}) } satisfies WorldRequest);
    });
  }
  /** Cells with a baked coarse shell (index `shell`: gzip bytes); empty for an index compiled without `--shell`. */
  /** Cells with a record shell of the record version this build reads (F1 #380); empty without `--facade-records`. */
  recordCells(): Set<string> {
    const s = this.index.shells;
    if (!s?.records || s.recordVersion !== FACADE_RECORD_VERSION) return new Set();
    return new Set(Object.entries(this.index.cells).filter(([, c]) => typeof c.facade === 'number' && c.facade > 0).map(([k]) => k));
  }
  shellCells(): Map<string, number> {
    const out = new Map<string, number>();
    for (const [k, c] of Object.entries(this.index.cells)) if (typeof c.shell === 'number' && c.shell > 0) out.set(k, c.shell);
    return out;
  }

  /** Cells with far prisms (index `far`: gzip bytes), for the far tier; empty for an index compiled without `--shell`. */
  farCells(): Map<string, number> {
    const out = new Map<string, number>();
    for (const [k, c] of Object.entries(this.index.cells)) if (typeof c.far === 'number' && c.far > 0) out.set(k, c.far);
    return out;
  }

  /** Leave the shared pool (it stays up for the other layers); in-flight replies are then ignored. */
  dispose(): void { if (this.restTimer) clearTimeout(this.restTimer); this.restTimer = null; this.unsubscribe?.(); this.unsubscribe = null; this.pool = null; }
}

/** String value → its one shared copy (`internStrings`). */
export type InternTable = Map<string, string>;
/** Entries beyond this are not added (a long ride's distinct values stay bounded); known ones still match. */
export const INTERN_LIMIT = 50_000;

/**
 * Replace every string value in a property bag (nested arrays and plain objects included) by one shared copy
 * from `table`. Structured clone (a worker's postMessage) makes a new string per occurrence: 289,000 property
 * strings, 5.6 M characters, over four z14 tiles on the main thread where the worker's decoded cells held one
 * per string-table entry. `id` is unique per building and is left alone. Same values, same objects.
 */
export function internStrings(bag: Record<string, unknown> | null | undefined, table: InternTable, depth = 0): void {
  if (!bag || depth > 4) return;
  const intern = (v: string): string => {
    const hit = table.get(v);
    if (hit !== undefined) return hit;
    if (table.size < INTERN_LIMIT) table.set(v, v);
    return v;
  };
  if (Array.isArray(bag)) {
    for (let i = 0; i < bag.length; i++) {
      const v = bag[i];
      if (typeof v === 'string') bag[i] = intern(v);
      else if (v && typeof v === 'object') internStrings(v as Record<string, unknown>, table, depth + 1);
    }
    return;
  }
  for (const k in bag) {
    if (!Object.prototype.hasOwnProperty.call(bag, k) || (depth === 0 && k === 'id')) continue;
    const v = bag[k];
    if (typeof v === 'string') bag[k] = intern(v);
    else if (v && typeof v === 'object') internStrings(v as Record<string, unknown>, table, depth + 1);
  }
}
