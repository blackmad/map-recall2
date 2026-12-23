/** Reads the paving looks of a ground cell (paving-v1, scripts/street-life/build-paving.ts); a missing file is no look. */
import { BAY_LINES_EXTRACT, decodeBayLines, type BayLine, type BayLinesCell } from './bayLines.js';
import { decodePaving, PAVING_EXTRACT, type PavingCell, type PavingManifest, type SurfaceLook } from './looks.js';

/** `?paving=0` (or `window.__canalRecallPaving = false`): every brick street and pavement in one colour, as before 2026-12-22. */
export function pavingLooksFlag(): boolean {
  const g = globalThis as { __canalRecallPaving?: boolean; location?: { search?: string } };
  return typeof g.__canalRecallPaving === 'boolean' ? g.__canalRecallPaving : !/[?&]paving=(0|false|off)\b/.test(g.location?.search ?? '');
}

const NONE: ReadonlyMap<number, SurfaceLook> = new Map();
/** `read` fetches (and unzips) a path under the extract root. A cell's file is kept until `forget`. */
export class PavingLooks {
  private manifest: Promise<ReadonlySet<string>> | null = null;
  private readonly cells = new Map<string, Promise<PavingCell | null>>();
  constructor(private readonly read: (path: string) => Promise<Uint8Array>) {}

  private json<T>(path: string): Promise<T> { return this.read(`${PAVING_EXTRACT}/${path}`).then(b => JSON.parse(new TextDecoder().decode(b)) as T); }

  /** Asks for a cell's file ahead of its use, beside the cell's other data. */
  async cell(key: string): Promise<PavingCell | null> {
    this.manifest ??= this.json<PavingManifest>('index.json').then(m => new Set(m.version === 2 ? m.cells : []), () => new Set<string>());
    if (!(await this.manifest).has(key)) return null;
    let p = this.cells.get(key);
    if (!p) this.cells.set(key, p = this.json<PavingCell>(`cells/${key}.json.gz`).catch(() => null));
    return p;
  }

  /** The looks of cell `key` by index in its road partition. */
  async of(key: string, surfaces: Parameters<typeof decodePaving>[1]): Promise<ReadonlyMap<number, SurfaceLook>> {
    const cell = await this.cell(key);
    return cell ? decodePaving(cell, surfaces) : NONE;
  }
  forget(keep: ReadonlySet<string>): void { for (const k of this.cells.keys()) if (!keep.has(k)) this.cells.delete(k); }
}

/** `?bayLines=0` (or `window.__canalRecallBayLines = false`): parking bays without their paint, as before 2026-12-22. */
export function bayLinesFlag(): boolean {
  const g = globalThis as { __canalRecallBayLines?: boolean; location?: { search?: string } };
  return typeof g.__canalRecallBayLines === 'boolean' ? g.__canalRecallBayLines : !/[?&]bayLines=(0|false|off)\b/.test(g.location?.search ?? '');
}
/** The paint round a cell's parking bays (bay-lines-v1, scripts/street-life/build-bay-lines.ts); a missing file is none. */
export class BayLines {
  private manifest: Promise<ReadonlySet<string>> | null = null;
  private readonly cells = new Map<string, Promise<BayLine[]>>();
  constructor(private readonly read: (path: string) => Promise<Uint8Array>) {}
  private json<T>(path: string): Promise<T> { return this.read(`${BAY_LINES_EXTRACT}/${path}`).then(b => JSON.parse(new TextDecoder().decode(b)) as T); }
  async of(key: string): Promise<BayLine[]> {
    this.manifest ??= this.json<{ version: number; cells: string[] }>('index.json').then(m => new Set(m.version === 1 ? m.cells : []), () => new Set<string>());
    if (!(await this.manifest).has(key)) return [];
    let p = this.cells.get(key);
    if (!p) this.cells.set(key, p = this.json<BayLinesCell>(`cells/${key}.json.gz`).then(decodeBayLines, () => []));
    return p;
  }
  forget(keep: ReadonlySet<string>): void { for (const k of this.cells.keys()) if (!keep.has(k)) this.cells.delete(k); }
}
