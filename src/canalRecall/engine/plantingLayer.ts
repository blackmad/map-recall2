// The city's planting in the ride: shrubs, ground cover, flower beds and hedges standing where the municipal register has
// them (planting/plantingData.ts), as leafy as the trees (planting/plantingModels.ts). They used to be a flat dark green.
//
// Beds load by 500 m cell round the rider; each bed's plants are worked out once, in slices of SLICE_MS a frame, and filed
// in TILE_M tiles. A tile is drawn near (every plant, leaf sprays), mid (every plant, closed clumps) or wide (one in three,
// spread wider) by its distance, and only when it is in view: each frame lists the tiles to draw and, when that list
// changed, copies their instances into one InstancedMesh per shape and level. A plant's ground is read before it is first
// drawn; a tile whose ground is not loaded waits and is asked again every GROUND_RETRY_MS, so nothing floats.
//
// Between the plants of a bed lies its earth (planting/soil.ts), one patch per plant that runs into the next.
//
// Plants bend down under the bike, and a rider who is in a bed (off the paths, or landed there) sees over it: the plants
// round them lie low until they leave (PART_GLSL).
//
// Default on; `?planting=0` (PLANTING=0, `__canalRecallPlanting = false`) never builds the layer. Phones draw less far.
import { radiusCentre } from '../rendererShared/riderViewBox';
import { fromLocal, toLocal } from '../ownGround/gameFrame';
import { LEAF_ALPHA_TEST, leafAtlas } from '../trees/leafAtlas';
import { softLeafEdges } from '../look/leafEdges';
import { calmFar, KEEP_NORMAL, loadPack, packTexture, freePlantsOn, type PlantPack } from '../freePlants/pack';
import { PLANTING_CELL_M, PLANTING_DIR, decodeArea, plantArea, type EncodedArea, type Plant, type PlantArea, type PlantingCell, type PlantingIndex } from '../planting/plantingData';
import { PLANT_LODS, PLANT_MODELS, plantMesh, plantTone, type PlantLod, type PlantModel } from '../planting/plantingModels';
import { SOIL_EDGE_GLSL, SOIL_PARS_GLSL, SOIL_QUAD, SOIL_VERTEX_GLSL } from '../planting/soil';

const W = () => globalThis as any;
export const MIN_ZOOM = 16;
export const TILE_M = 32;
/** Drawn near, mid and wide to these distances of the rider, metres, to the nearest edge of the tile (a tile switches whole). */
export const RANGES = { desktop: { near: 18, mid: 70, wide: 240 }, touch: { near: 8, mid: 45, wide: 120 } } as const;
/** Low plants (flowers, ground cover) stand closest together and are small: near only within this share of the near distance. */
const LOW_NEAR = 0.6;
/** What is drawn: the plants, and the earth of their beds. */
type Drawn = PlantModel | 'soil';
const DRAWN: readonly Drawn[] = [...PLANT_MODELS, 'soil'];
const LOW: ReadonlySet<Drawn> = new Set<Drawn>(['leafy', 'bloom', 'spike', 'tussock']);
const lodAt = (model: Drawn, d: number, r: { near: number; mid: number }): PlantLod => (d < r.near * (LOW.has(model) ? LOW_NEAR : 1) ? 'near' : d < r.mid ? 'mid' : 'wide');
/** Work on new beds in one frame at most, ms. */
export const SLICE_MS = 1.5;
export const GROUND_RETRY_MS = 400;
/** The share of plants the wide level keeps (the first of a tile's instances: they are in order of `u`). */
const WIDE_KEEP = 0.36;
/** A rider in a bed is under some plant's leaves. The plants round them take this many seconds to lie down or stand up. */
const PART_S = 0.35;
/**
 * `uRider`: the rider in the layer's metres, z 0..1 how much they are in a bed. A plant touching the rider bends to a
 * seventh, but not below FLAT_M: ground cover gives way under a wheel and stays a plant. In a
 * bed nothing within 7 m stands higher than LOW_M, rising to full height at 13: flowers and ground cover are lower than
 * that and keep their shape. Measured at each corner of a leaf, not at each plant, so a hedge's top stays one line.
 * From a path beside the bed nothing changes.
 */
const LOW_M = 0.5, FLAT_M = 0.24;
const PART_GLSL = `
#ifdef USE_INSTANCING
 float partW = 0.5 * length(instanceMatrix[1].xyz);
 transformed.z *= min(mix(clamp(${FLAT_M.toFixed(2)} / max(instanceMatrix[2].z, 0.01), 0.14, 1.0), 1.0, smoothstep(partW, partW + 0.6, distance(instanceMatrix[3].xy, uRider.xy))),
  mix(min(1.0, ${LOW_M.toFixed(2)} / max(instanceMatrix[2].z, 0.01)), 1.0, smoothstep(7.0, 13.0, distance((instanceMatrix * vec4(position, 1.0)).xy, uRider.xy) + 13.0 * (1.0 - uRider.z))));
#endif`;
/** The most a hedge piece or a patch of earth leans, metres per metre: more is a wall or a ditch beside it, not a slope. */
const MAX_RISE = 0.6;
/** The slope under a patch of earth is read over this many metres. */
const SLOPE_M = 0.5;
/** Beds are forgotten once they are this much farther than the wide range. */
const FORGET_M = 200;

type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> }; __canalRecallPlanting?: boolean; matchMedia?: (q: string) => { matches: boolean } };
export function plantingOn(): boolean {
  const g = globalThis as G;
  if (typeof g.__canalRecallPlanting === 'boolean') return g.__canalRecallPlanting;
  return !/[?&]planting=0\b/.test(g.location?.search ?? '') && g.process?.env?.PLANTING !== '0';
}

type GroundBase = (p: [number, number]) => number | undefined;
/** The instances of one shape in one tile, in order of `u`. */
interface Run { model: Drawn; n: number; matrices: Float32Array; colours: Float32Array; lngLat: Float64Array; /** A hedge piece's two ends, or two places beside a patch of earth: it leans with the ground between them. */ ends?: Float64Array }
interface Tile { key: number; x: number; y: number; beds: Map<number, Run[]>; /** Merged for drawing once its ground is known. */ runs: Run[] | null; z0: number; z1: number; retryAt: number; version: number }
interface Batch { mesh: any; cap: number }

export class PlantingLayer {
  readonly debug = { ready: false, cells: 0, beds: 0, waiting: 0, plants: 0, tiles: 0, unknownGround: 0, drawn: 0, triangles: 0, draws: 0, fills: 0, workMs: 0 };
  private readonly scene: any; private readonly transform: any; private readonly origin: any; private readonly scale: number;
  private readonly clipFromLocal: any; private readonly frustum: any; private readonly sphere: any; private readonly tint: any;
  private unregister: (() => void) | null; private material: any = null; private soilMaterial: any = null; private leafMap: any = null;
  /** Bushes and hedges in the shapes of the free models (freePlants/pack.ts). */
  private pack: PlantPack | null = null; private kitMaterial: any = null;
  private readonly range = (globalThis as G).matchMedia?.('(pointer: coarse)')?.matches ? RANGES.touch : RANGES.desktop;
  private root: string | null = null; private index: Set<string> | null = null;
  private readonly cells = new Map<string, { id: number; area: PlantArea; state: 'new' | 'queued' | 'done' }[] | null>();
  private queue: { id: number; area: PlantArea; state: 'new' | 'queued' | 'done' }[] = [];
  private job: { bed: { id: number; area: PlantArea; state: 'new' | 'queued' | 'done' }; work: Generator<void, Plant[]> } | null = null;
  private readonly tiles = new Map<number, Tile>();
  private readonly batches = new Map<string, Batch>();
  private groundBase: GroundBase | null = null; private suspended = false;
  private plannedAt: [number, number] | null = null; private nextId = 1; private signature = ''; private version = 0; private readonly part = { value: null as any }; private partAt = 0;
  private wake: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly cameraMap: any, private readonly mercator: any, private readonly opts: { sharedFrame?: any; camera?: any; rider?: () => [number, number] | null } = {}) {
    const { THREE } = W().CanalRecallThree;
    this.scene = new THREE.Group(); this.scene.name = 'planting';
    this.origin = mercator.MercatorCoordinate.fromLngLat([4.9, 52.37], 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.clipFromLocal = new THREE.Matrix4(); this.frustum = new THREE.Frustum(); this.sphere = new THREE.Sphere(); this.tint = new THREE.Color(); this.part.value = new THREE.Vector3(1e9, 1e9, 0);
    this.unregister = opts.sharedFrame?.register('planting', {
      root: this.scene, lateRoot: () => this.scene,
      mercatorFromLocal: () => this.transform.elements,
      beforeRender: (ctx: any) => {
        if (!this.index || this.suspended || ctx.zoom < MIN_ZOOM) { this.debug.draws = 0; return false; }
        this.clipFromLocal.multiplyMatrices(ctx.clipFromWorld, ctx.worldFromMercator).multiply(this.transform);
        return this.frame();
      },
    }, { order: 31 }) ?? null;
  }

  async load(extractPath: string): Promise<void> {
    if (!extractPath.endsWith('/amsterdam')) return;
    try {
      this.root = `${extractPath}/${PLANTING_DIR}`;
      if (freePlantsOn('beds')) this.pack ??= await loadPack(extractPath);
      // Sent while the game loads: 4 MB and its smaller sizes in the frame of the first plant are felt.
      if (this.pack) this.opts.sharedFrame?.uploadTexture?.(packTexture(W().CanalRecallThree.THREE, this.pack));
      const index = await this.json(`${this.root}/cells.json`) as PlantingIndex | null;
      if (!index) return;
      if (index.version !== 1 || !Array.isArray(index.cells)) throw new Error('Invalid planting index');
      this.index = new Set(index.cells); this.debug.ready = true;
      // Drawn here, while the game loads: the first bed of a ride held the picture for 0.1 s.
      leafAtlas();
      this.cameraMap.triggerRepaint?.();
    } catch (error) { console.warn('Planting unavailable.', error); }
  }
  /** A JSON file, gunzipped here when the server did not say it was gzip. */
  private async json(path: string): Promise<unknown> {
    const res = await fetch(new URL(path, location.href));
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    return JSON.parse(bytes[0] === 0x1f && bytes[1] === 0x8b ? await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text() : new TextDecoder().decode(bytes));
  }
  setGroundBase(fn: GroundBase | null): void { this.groundBase = fn; this.refreshGroundBases(); }
  /** New relief: every tile reads its ground again before the next fill, a few a frame (`lift`). */
  refreshGroundBases(): void { for (const t of this.tiles.values()) t.retryAt = 0; this.cameraMap.triggerRepaint?.(); }
  setSuspended(v: boolean): void { const was = this.suspended; this.suspended = !!v; if (was && !v) this.cameraMap.triggerRepaint?.(); }
  /** Work left near the rider: beds to plant, or plants whose ground is not known (the frame command waits for it). */
  get busy(): boolean { return !!this.index && (this.debug.waiting > 0 || this.debug.unknownGround > 0 || [...this.cells.values()].includes(null)); }
  remove(): void {
    if (this.wake) clearTimeout(this.wake);
    this.unregister?.(); this.unregister = null; this.index = null; this.queue = []; this.job = null; this.tiles.clear(); this.cells.clear();
    for (const b of this.batches.values()) { this.scene.remove(b.mesh); b.mesh.geometry.dispose(); b.mesh.dispose?.(); }
    this.batches.clear(); this.material?.dispose(); this.leafMap?.dispose(); this.material = this.leafMap = null;
    this.kitMaterial?.dispose(); this.kitMaterial = null; this.soilMaterial?.dispose(); this.soilMaterial = null;
  }

  private rider(): [number, number] | null {
    const view = (this.opts.camera ?? this.cameraMap?.api)?.center?.() ?? this.cameraMap?.getCenter?.();
    const c = radiusCentre(this.opts.rider?.() ?? null, view ? { lng: view.lng, lat: view.lat } : { lng: NaN, lat: NaN });
    return Number.isFinite(c[0]) && Number.isFinite(c[1]) ? toLocal(c[0], c[1]) as [number, number] : null;
  }

  private frame(): boolean {
    const at = this.rider(), t0 = performance.now();
    if (!at) return false;
    if (!this.plannedAt || Math.hypot(at[0] - this.plannedAt[0], at[1] - this.plannedAt[1]) > TILE_M / 2) this.plan(at);
    const more = this.plant(t0 + SLICE_MS);
    this.lift(t0, t0 + SLICE_MS);
    const parting = this.standAside(at, t0), list = this.visible(at);
    if (list.sig !== this.signature) this.fill(list);
    this.debug.workMs = +(performance.now() - t0).toFixed(2);
    if (more || parting) this.cameraMap.triggerRepaint?.();
    // Waiting for relief asks for a frame now and then, not for every frame (a still view must stay still).
    else if (this.debug.unknownGround && !this.wake) this.wake = setTimeout(() => { this.wake = null; this.cameraMap.triggerRepaint?.(); }, GROUND_RETRY_MS);
    return this.debug.draws > 0;
  }

  /** The rider moved: fetch the cells in reach, queue their near beds nearest first, forget what is far behind. */
  private plan(at: [number, number]): void {
    this.plannedAt = at;
    const reach = this.range.wide + TILE_M, gone = reach + FORGET_M;
    const away = (b: readonly number[]) => Math.hypot(Math.max(b[0] - at[0], 0, at[0] - b[2]), Math.max(b[1] - at[1], 0, at[1] - b[3]));
    for (let i = Math.floor((at[0] - reach) / PLANTING_CELL_M); i <= Math.floor((at[0] + reach) / PLANTING_CELL_M); i++) for (let j = Math.floor((at[1] - reach) / PLANTING_CELL_M); j <= Math.floor((at[1] + reach) / PLANTING_CELL_M); j++) {
      const key = `${i}_${j}`;
      if (this.index!.has(key) && !this.cells.has(key)) void this.fetchCell(key);
    }
    for (const [key, beds] of this.cells) {
      if (!beds) continue;
      const [i, j] = key.split('_').map(Number), x = i * PLANTING_CELL_M, y = j * PLANTING_CELL_M;
      if (away([x, y, x + PLANTING_CELL_M, y + PLANTING_CELL_M]) > gone + PLANTING_CELL_M) { this.cells.delete(key); continue; }
      for (const b of beds) if (b.state === 'new' && away(b.area.box) < reach) { b.state = 'queued'; this.queue.push(b); }
    }
    // A bed is dropped with its tiles only when all of it is far away: a park wood can be hundreds of metres long.
    const drop = new Set<number>();
    for (const beds of this.cells.values()) for (const b of beds ?? []) if (b.state !== 'new' && away(b.area.box) > gone) { b.state = 'new'; drop.add(b.id); }
    this.queue = this.queue.filter(b => !drop.has(b.id)).sort((a, b) => away(a.area.box) - away(b.area.box));
    if (this.job && drop.has(this.job.bed.id)) this.job = null;
    for (const [key, t] of this.tiles) {
      if (Math.hypot(t.x + TILE_M / 2 - at[0], t.y + TILE_M / 2 - at[1]) < gone) continue;
      for (const id of [...t.beds.keys()]) if (drop.has(id)) { t.beds.delete(id); t.runs = null; }
      if (!t.beds.size) this.tiles.delete(key);
    }
    this.debug.waiting = this.queue.length + (this.job ? 1 : 0);
  }
  private async fetchCell(key: string): Promise<void> {
    this.cells.set(key, null);
    try {
      const cell = await this.json(`${this.root}/cells/${key}.json.gz`) as PlantingCell | null;
      if (!this.index) return;
      this.cells.set(key, (cell?.areas ?? []).map((a: EncodedArea) => ({ id: this.nextId++, area: decodeArea(a), state: 'new' as const })));
    } catch { this.cells.set(key, []); }
    this.debug.cells = this.cells.size; this.plannedAt = null; this.cameraMap.triggerRepaint?.();
  }

  /** Plant queued beds until `until`; true while there are more. */
  private plant(until: number): boolean {
    while (this.job || this.queue.length) {
      if (!this.job) { const bed = this.queue.shift()!; this.job = { bed, work: plantArea(bed.area) }; }
      const step = this.job.work.next();
      if (step.done) { this.file(this.job.bed, step.value); this.job.bed.state = 'done'; this.job = null; this.debug.beds++; }
      if (performance.now() > until) break;
    }
    this.debug.waiting = this.queue.length + (this.job ? 1 : 0);
    return this.debug.waiting > 0;
  }
  /** A bed's plants into the tiles they stand in, as instance arrays (heights come with the ground, in `lift`). */
  private file(bed: { id: number; area: PlantArea }, plants: Plant[]): void {
    const by = new Map<number, Map<Drawn, Plant[]>>();
    for (const p of plants) {
      const k = (Math.floor(p.x / TILE_M) + 0x8000) * 0x10000 + Math.floor(p.y / TILE_M) + 0x8000, { model } = p.species;
      let m = by.get(k); if (!m) by.set(k, (m = new Map()));
      for (const d of p.soil ? [model, 'soil' as const] : [model]) { const l = m.get(d); if (l) l.push(p); else m.set(d, [p]); }
    }
    for (const [key, models] of by) {
      let t = this.tiles.get(key);
      if (!t) this.tiles.set(key, (t = { key, x: (Math.floor(key / 0x10000) - 0x8000) * TILE_M, y: ((key % 0x10000) - 0x8000) * TILE_M, beds: new Map(), runs: null, z0: 0, z1: 0, retryAt: 0, version: 0 }));
      const runs: Run[] = [];
      for (const [model, list] of models) {
        const n = list.length, r: Run = { model, n, matrices: new Float32Array(16 * n), colours: new Float32Array(3 * n), lngLat: new Float64Array(2 * n), ...(model === 'hedge' || model === 'soil' ? { ends: new Float64Array(4 * n) } : {}) };
        // For the wide level a hedge keeps every third piece along its length (they are in order); the rest go by `u`.
        if (model === 'hedge') { const o = [0, 1, 2].flatMap(k => list.filter((_, i) => i % 3 === k)); list.splice(0, n, ...o); } else list.sort((a, b) => a.u - b.u);
        list.forEach((p, i) => {
          const e = model === 'soil' ? p.soil! : null, [lng, lat] = fromLocal(e?.x ?? p.x, e?.y ?? p.y), q = this.mercator.MercatorCoordinate.fromLngLat([lng, lat], 0), c = Math.cos(p.yaw), s = Math.sin(p.yaw), o = 16 * i, m = r.matrices;
          const along = model === 'hedge' ? 1 : p.wide;
          m[o] = c * along; m[o + 1] = s * along; m[o + 4] = -s * p.wide; m[o + 5] = c * p.wide; m[o + 10] = p.high;
          m[o + 12] = (q.x - this.origin.x) / this.scale; m[o + 13] = -(q.y - this.origin.y) / this.scale; m[o + 14] = NaN; m[o + 15] = 1;
          r.lngLat[2 * i] = lng; r.lngLat[2 * i + 1] = lat;
          if (e) { const cs = Math.cos(e.turn), sn = Math.sin(e.turn), a = 2 * e.along, b = 2 * e.across; m.set([a * cs, a * sn, 0, 0, -b * sn, b * cs, 0, 0, 0, 0, 1], o); r.colours.fill(1, 3 * i, 3 * i + 3); r.ends!.set([...fromLocal(e.x + SLOPE_M, e.y), ...fromLocal(e.x, e.y + SLOPE_M)], 4 * i); return; }
          if (model === 'hedge') for (const k of [0, 1]) r.ends!.set(fromLocal(p.x + (k - 0.5) * c, p.y + (k - 0.5) * s), 4 * i + 2 * k);
          this.tint.set(p.species.hex).multiplyScalar(plantTone(model === 'hedge', p.u)).toArray(r.colours, 3 * i);
        });
        runs.push(r); this.debug.plants += n;
      }
      t.beds.set(bed.id, runs); t.runs = null; t.retryAt = 0;
    }
    this.debug.tiles = this.tiles.size;
  }
  /** Stand tiles on their ground. One with any plant on unknown ground is not drawn (or keeps standing as it was) until it is known. */
  private lift(now: number, until: number): void {
    let unknown = 0;
    for (const t of this.tiles.values()) {
      const far = this.plannedAt && Math.hypot(t.x + TILE_M / 2 - this.plannedAt[0], t.y + TILE_M / 2 - this.plannedAt[1]) > this.range.wide + TILE_M;
      if (far || t.retryAt === Infinity) continue;
      if (t.retryAt > now || performance.now() > until + 1) { if (!t.runs) unknown++; continue; }
      const read = (at: Float64Array, i: number) => this.groundBase?.([at[i], at[i + 1]]) ?? NaN;
      let known = true, moved = !t.runs, z0 = Infinity, z1 = -Infinity;
      for (const runs of t.beds.values()) for (const r of runs) for (let i = 0; i < r.n; i++) {
        const o = 16 * i + 14, soil = r.model === 'soil';
        // Earth that keeps its height keeps its slope: ground is read again every time some arrives.
        if (soil) { const z = read(r.lngLat, 2 * i); if (Math.abs(r.matrices[o] - z) < 0.01) { if (z < z0) z0 = z; if (z > z1) z1 = z; continue; } }
        const a = r.ends ? read(r.ends, 4 * i) : 0, b = r.ends ? read(r.ends, 4 * i + 2) : 0, z = r.ends && !soil ? (a + b) / 2 : read(r.lngLat, 2 * i);
        if (!Number.isFinite(z + a + b)) { known = false; continue; }
        // Lean with the ground: a hedge piece (1 long) along its length, a patch of earth both ways.
        if (r.ends) {
          const m = r.matrices, q = o - 14, slope = (v: number) => Math.max(-MAX_RISE, Math.min(MAX_RISE, v)), x = soil ? slope((a - z) / SLOPE_M) : 0, y = soil ? slope((b - z) / SLOPE_M) : 0;
          for (const [at, lean] of soil ? [[q + 2, x * m[q] + y * m[q + 1]], [q + 6, x * m[q + 4] + y * m[q + 5]]] : [[q + 2, slope(b - a)]]) if (Math.abs(m[at] - lean) > 0.005) { m[at] = lean; moved = true; }
        }
        if (!(Math.abs(r.matrices[o] - z) < 0.01)) { r.matrices[o] = z; moved = true; }
        if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      if (!known) { t.retryAt = now + GROUND_RETRY_MS; if (!t.runs) unknown++; continue; }
      t.retryAt = Infinity;
      if (moved) { t.runs = [...t.beds.values()].flat(); t.z0 = z0; t.z1 = z1; t.version = ++this.version; }
    }
    this.debug.unknownGround = unknown;
  }

  /** Tell the shader where the rider is, and ease the plants down or up; true while they move. */
  private standAside(at: [number, number], now: number): boolean {
    const [lng, lat] = fromLocal(at[0], at[1]), q = this.mercator.MercatorCoordinate.fromLngLat([lng, lat], 0), v = this.part.value;
    v.x = (q.x - this.origin.x) / this.scale; v.y = -(q.y - this.origin.y) / this.scale;
    let inBed = false;
    const i = Math.floor(at[0] / TILE_M), j = Math.floor(at[1] / TILE_M), t = this.tiles.get((i + 0x8000) * 0x10000 + j + 0x8000);
    for (const r of t?.runs ?? []) if (r.model !== 'soil') for (let k = 0; k < r.n && !inBed; k++) { const o = 16 * k + 12; inBed = Math.hypot(r.matrices[o] - v.x, r.matrices[o + 1] - v.y) < 0.5 * Math.hypot(r.matrices[o - 8], r.matrices[o - 7]); }
    const step = Math.min(0.1, Math.max(0, now - this.partAt) / 1000) / PART_S, want = inBed ? 1 : 0;
    this.partAt = now;
    v.z = want > v.z ? Math.min(want, v.z + step) : Math.max(want, v.z - step);
    return v.z !== want;
  }

  /** The tiles in view and their level, nearest first. */
  private visible(at: [number, number]): { sig: string; tiles: { t: Tile; d: number }[] } {
    this.frustum.setFromProjectionMatrix(this.clipFromLocal);
    const tiles: { t: Tile; d: number }[] = [], half = TILE_M / 2;
    for (const t of this.tiles.values()) {
      if (!t.runs) continue;
      const d = Math.hypot(Math.max(t.x - at[0], 0, at[0] - t.x - TILE_M), Math.max(t.y - at[1], 0, at[1] - t.y - TILE_M));
      if (d > this.range.wide) continue;
      const m = t.runs[0].matrices;
      // The tile's centre in the frame's metres: its first plant's place there, moved by where that plant is in the tile.
      const [px, py] = toLocal(t.runs[0].lngLat[0], t.runs[0].lngLat[1]);
      this.sphere.center.set(m[12] + t.x + half - px, m[13] + t.y + half - py, (t.z0 + t.z1) / 2 + 1);
      this.sphere.radius = Math.hypot(half, half) + 3 + (t.z1 - t.z0) / 2;
      if (!this.frustum.intersectsSphere(this.sphere)) continue;
      tiles.push({ t, d });
    }
    tiles.sort((a, b) => a.d - b.d || a.t.key - b.t.key);
    return { sig: tiles.map(({ t, d }) => `${t.key}.${t.version}${lodAt('leafy', d, this.range)[0]}${lodAt('bush0', d, this.range)[0]}`).sort().join(), tiles };
  }
  /** Copy the listed tiles' instances into the batches. */
  private fill(list: { sig: string; tiles: { t: Tile; d: number }[] }): void {
    this.signature = list.sig;
    const count = new Map<string, number>(), take = (r: Run, lod: PlantLod) => (lod !== 'wide' ? r.n : r.model === 'soil' ? 0 : Math.ceil(r.n * WIDE_KEEP));
    for (const { t, d } of list.tiles) for (const r of t.runs!) { const lod = lodAt(r.model, d, this.range), id = `${r.model}/${lod}`; count.set(id, (count.get(id) ?? 0) + take(r, lod)); }
    let drawn = 0, draws = 0, triangles = 0;
    for (const model of DRAWN) for (const lod of PLANT_LODS) {
      const id = `${model}/${lod}`, n = count.get(id) ?? 0, b = n ? this.batch(model, lod, n) : this.batches.get(id);
      if (!b) continue;
      b.mesh.visible = n > 0; b.mesh.count = n;
      if (!n) continue;
      let o = 0;
      const M = b.mesh.instanceMatrix, C = b.mesh.instanceColor;
      for (const e of list.tiles) if (lodAt(model, e.d, this.range) === lod) for (const r of e.t.runs!) if (r.model === model) {
        const k = take(r, lod);
        M.array.set(k === r.n ? r.matrices : r.matrices.subarray(0, 16 * k), 16 * o); C.array.set(k === r.n ? r.colours : r.colours.subarray(0, 3 * k), 3 * o); o += k;
      }
      for (const [a, w] of [[M, 16], [C, 3]]) { a.clearUpdateRanges?.(); a.addUpdateRange?.(0, w * n); a.needsUpdate = true; }
      drawn += n; draws++; triangles += n * b.mesh.userData.triangles;
    }
    Object.assign(this.debug, { drawn, draws, triangles, fills: this.debug.fills + 1 });
  }
  private batch(model: Drawn, lod: PlantLod, n: number): Batch {
    const id = `${model}/${lod}`, held = this.batches.get(id);
    if (held && held.cap >= n) return held;
    const { THREE } = W().CanalRecallThree, cap = Math.max(256, 2 ** Math.ceil(Math.log2(n)));
    let geometry = held?.mesh.geometry;
    if (!geometry) {
      const d = model === 'soil' ? SOIL_QUAD : this.pack?.meshes.get(`plant-${model}/${lod}`) ?? plantMesh(model, lod);
      geometry = new THREE.BufferGeometry();
      for (const [name, a, w] of [['position', d.positions, 3], ['normal', d.normals, 3], ['color', d.colours, 3], ['bark', d.bark, 1], ['uv', d.uvs, 2]] as [string, Float32Array, number][]) geometry.setAttribute(name, new THREE.BufferAttribute(a, w));
    }
    const mesh = new THREE.InstancedMesh(geometry, model === 'soil' ? this.soil() : this.leaves(!!this.pack?.meshes.has(`plant-${model}/${lod}`)), cap);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * cap), 3);
    mesh.instanceMatrix.setUsage?.(THREE.DynamicDrawUsage); mesh.instanceColor.setUsage?.(THREE.DynamicDrawUsage);
    mesh.name = `planting/${id}`; if (model === 'soil') mesh.renderOrder = 1; // after the plants, which hide most of it
    mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = !!this.opts.sharedFrame; mesh.userData.triangles = geometry.attributes.position.count / 3;
    if (held) { this.scene.remove(held.mesh); held.mesh.dispose?.(); }
    this.scene.add(mesh);
    const b = { mesh, cap };
    this.batches.set(id, b);
    return b;
  }
  /** The trees' leaf material (inventory-trees-source.js `leaves`): leaf atlas, alpha test, fixed colours where `bark` is 1. */
  private leaves(kit = false): any {
    if (kit) return this.kitMaterial ??= this.leafMaterial(packTexture(W().CanalRecallThree.THREE, this.pack!), true);
    if (this.material) return this.material;
    const { THREE } = W().CanalRecallThree, levels = leafAtlas(), map = new THREE.DataTexture(levels[0].data, levels[0].width, levels[0].height, THREE.RGBAFormat);
    map.mipmaps = levels; map.generateMipmaps = false; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
    this.leafMap = map;
    return (this.material = this.leafMaterial(map, false));
  }
  /** The earth of a bed (planting/soil.ts): crumbs and a ragged edge worked out per pixel, no picture. */
  private soil(): any {
    if (this.soilMaterial) return this.soilMaterial;
    const { THREE } = W().CanalRecallThree, m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, vertexColors: true });
    m.onBeforeCompile = (shader: any) => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec4 vSoil;`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${SOIL_VERTEX_GLSL}`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${SOIL_PARS_GLSL}`).replace('#include <color_fragment>', `#include <color_fragment>\n${SOIL_EDGE_GLSL}`);
    };
    m.customProgramCacheKey = () => 'canal-planting-soil';
    return (this.soilMaterial = m);
  }
  private leafMaterial(map: any, kit: boolean): any {
    const { THREE } = W().CanalRecallThree, m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.93, vertexColors: true, map, alphaTest: kit ? 0.4 : LEAF_ALPHA_TEST });
    m.onBeforeCompile = (shader: any) => { if (kit) shader.fragmentShader = calmFar(shader.fragmentShader).replace('#include <normal_fragment_begin>', KEEP_NORMAL(THREE.ShaderChunk.normal_fragment_begin)); shader.uniforms.uRider = this.part; shader.vertexShader = 'attribute float bark;\nuniform vec3 uRider;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${PART_GLSL}`).replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = mix(vColor.rgb, color.rgb, bark);'); };
    m.customProgramCacheKey = () => (kit ? 'canal-planting-kit' : 'canal-planting');
    return softLeafEdges(m);
  }
}
