/**
 * Building types served a few to a file. The site's host takes 20,000 files and every type is a small GLB of its own, which the
 * game used to ask for one after the other. Types that stand within the same 700 m square go together: a place asks for four
 * files instead of twenty, for no more bytes (they compress better side by side). The single GLBs stay in the repository,
 * because every builder and audit reads those; firebase.json keeps them off the site. scripts/hosting/bundle-types.ts makes the
 * packs (`npm run types:bundle`; `npm run check:type-packs` fails when they differ). Pure but for the fetch.
 */
import type {RuntimeInstance} from './runtime.ts';

/** `packs/index.json`: every pack, a stamp of its content (asked for as `?v=`, so an old copy is never read), and its types. */
export type PackIndex = Record<string, {v: string; units: string[]}>;

const CELL_KM = 0.7;
const cellOf = ([lng, lat]: readonly [number, number]): string => `${Math.floor(lng * 67.98 / CELL_KM)}_${Math.floor(lat * 111.26 / CELL_KM)}`;

/** The types of each pack: a type goes where most of its houses stand. */
export function packUnits(instances: readonly Pick<RuntimeInstance, 'unit' | 'anchor'>[]): Map<string, string[]> {
  const cells = new Map<string, Map<string, number>>(), packs = new Map<string, string[]>();
  for (const {unit, anchor} of instances) {
    const of = cells.get(unit) ?? cells.set(unit, new Map()).get(unit)!, cell = cellOf(anchor);
    of.set(cell, (of.get(cell) ?? 0) + 1);
  }
  for (const unit of [...cells.keys()].sort()) {
    const [[cell]] = [...cells.get(unit)!].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    (packs.get(cell) ?? packs.set(cell, []).get(cell)!).push(unit);
  }
  return new Map([...packs].sort((a, b) => (a[0] < b[0] ? -1 : 1)));
}

/** A line of JSON, `{unit: [offset, length]}`, and the GLBs behind it. */
export function encodePack(files: readonly (readonly [unit: string, bytes: Uint8Array])[]): Uint8Array {
  const at: Record<string, [number, number]> = {};
  let size = 0;
  for (const [unit, bytes] of files) { at[unit] = [size, bytes.length]; size += bytes.length; }
  const head = new TextEncoder().encode(`${JSON.stringify(at)}\n`), out = new Uint8Array(head.length + size);
  out.set(head);
  for (const [unit, bytes] of files) out.set(bytes, head.length + at[unit][0]);
  return out;
}
export function decodePack(pack: Uint8Array): Map<string, Uint8Array> {
  const end = pack.indexOf(10);
  if (end < 0) throw new Error('not a pack of building types');
  const at = JSON.parse(new TextDecoder().decode(pack.subarray(0, end))) as Record<string, [number, number]>;
  return new Map(Object.entries(at).map(([unit, [offset, length]]) => {
    const bytes = pack.subarray(end + 1 + offset, end + 1 + offset + length);
    if (bytes.length !== length) throw new Error(`the pack is cut short at ${unit}`);
    return [unit, bytes];
  }));
}

/** Hands out single types. Areas beside each other ask for the same pack, so the last few are kept; a failed one is asked for again. */
export class TypePackReader {
  private index?: Promise<Map<string, {file: string}>>;
  private readonly packs = new Map<string, Promise<Map<string, Uint8Array>>>();
  constructor(private readonly root: string, private readonly keep = 2, private readonly get: (url: string, init?: RequestInit) => Promise<Response> = (url, init) => fetch(url, init)) {}

  /** The type's GLB, a copy of its own. */
  async glb(unit: string): Promise<ArrayBuffer> {
    if (!this.index) {
      const p = this.index = this.ask('index.json', {cache: 'no-cache'}).then(r => r.json()).then((index: PackIndex) =>
        new Map(Object.entries(index).flatMap(([cell, {v, units}]) => units.map((u): [string, {file: string}] => [u, {file: `${cell}.bin?v=${v}`}]))));
      p.catch(() => { if (this.index === p) this.index = undefined; });
    }
    const file = (await this.index).get(unit)?.file;
    if (!file) throw new Error(`no building type ${unit}`);
    let pack = this.packs.get(file);
    if (!pack) {
      const p = pack = this.ask(file).then(r => r.arrayBuffer()).then(b => decodePack(new Uint8Array(b)));
      p.catch(() => { if (this.packs.get(file) === p) this.packs.delete(file); });
    }
    this.packs.delete(file); this.packs.set(file, pack);
    for (const old of this.packs.keys()) { if (this.packs.size <= this.keep) break; this.packs.delete(old); }
    const bytes = (await pack).get(unit);
    if (!bytes) throw new Error(`no building type ${unit} in ${file}`);
    return bytes.slice().buffer;
  }
  private async ask(file: string, init?: RequestInit): Promise<Response> {
    const r = await this.get(`${this.root}packs/${file}`, init);
    if (!r.ok) throw new Error(`building-types/packs/${file}: ${r.status}`);
    return r;
  }
}

let page: TypePackReader | undefined;
/**
 * For the pages that show one model by its address: `building-types/<unit>.glb` is not on the site, so it becomes the address of
 * a copy out of its pack. Any other address is given back as it is. The caller revokes a `blob:` it no longer needs.
 */
export async function modelAddress(url: string): Promise<string> {
  const m = /^(.*building-types\/)([^/?]+)\.glb$/.exec(url);
  if (!m || m[1].startsWith('blob:')) return url;
  page ??= new TypePackReader(m[1]);
  return URL.createObjectURL(new Blob([await page.glb(m[2])], {type: 'model/gltf-binary'}));
}
