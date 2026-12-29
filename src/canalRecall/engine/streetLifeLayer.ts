// Things standing in the street, drawn round the rider (lane street-realism, 2026-12-22): cars in the real parking bays
// (parked-cars-v1) and plants, benches and scooters along the fronts (front-greens-v1). One StreetLifeLayer per set.
// Tiles load as the rider nears them and are dropped behind. Many of a few models (cars): one InstancedMesh per model and
// detail level. A few of many (fronts, `merged`): one mesh of them all. One vertex-colour material a set, whose magenta faces take the item's paint; within `near` the full shape, beyond it the light
// one; a screen-door dither fades items out from `fade` to `radius`. A dark patch under each stands in for its shadow,
// so the sun's shadow pass draws none of them.
// Cars are off unless `?parkedCars=1` (PARKED_CARS_DEFAULT). `?frontGreens=0`, `?frontLeaves=0` (the leaves of front-leaves-v1), `?streetPosts=0`, `?streetBins=0`, `?hangingLights=0`, `?roadCovers=0`: that set is not fetched, registered or drawn.
import { RebuildCoalescer, extrasRebuildSync } from '../rendererShared/rebuildCoalescer';
import { GroundHeights, GroundWait } from '../rendererShared/knownGround';
import { InstanceCull } from '../rendererShared/instanceCull';
import { radiusCentre } from '../rendererShared/riderViewBox';
import { ROAD_LIFT, SIDEWALK_TOP } from '../ownGround/roadSurfaces';
import { toLocal } from '../terraces/extract';
import { carModel, CAR_SHAPES, type CarMesh, type CarModelId } from '../parkedCars/carModels';
import { CAR_PAINTS, CAR_TILE_M, PARKED_CARS_DEFAULT, PARKED_CARS_EXTRACT, decodeTile, tileKeyAt, type CarPaint } from '../parkedCars/extract';
import { TilePackReader } from '../parkedCars/tilePacks';
import { FRONT_GREENS_DEFAULT, FRONT_GREENS_EXTRACT, decodeGreens } from '../frontGreens/extract';
import { FRONT_LEAVES_EXTRACT, decodeLeaves } from '../frontGreens/leaves';
import { tuftModel, type Tuft } from '../frontGreens/tuft';
import { softLeafEdges } from '../look/leafEdges';
import { POST_SHADE, STREET_POSTS_EXTRACT, decodePosts, postMesh } from '../streetPosts/extract';
import { STREET_BINS_EXTRACT, decodeBins } from '../streetBins/extract';
import { binMesh, binShade, type BinId } from '../streetBins/binModels';
import { HANGING_LIGHTS_EXTRACT, decodeLights } from '../hangingLights/extract';
import { lightMesh } from '../hangingLights/models';
import { ROAD_COVERS_EXTRACT, coverMesh, decodeCovers } from '../roadCovers/extract';
import { GREEN_SHADE, greenModel, type GreenModelId } from '../frontGreens/models';
import { calmFar, KEEP_NORMAL, loadPack, packTexture, freePlantsOn, type PlantMesh, type PlantPack } from '../freePlants/pack';

const W = () => globalThis as any;
function flagOn(name: string, env: string, kill: string, dflt: boolean): boolean {
  const g = W(), v = new URLSearchParams(g.location?.search ?? '').get(name);
  if (v === '0' || g.process?.env?.[env] === '0' || g[kill] === false) return false;
  return v === '1' || dflt;
}
export const parkedCarsOn = (): boolean => flagOn('parkedCars', 'PARKED_CARS', '__canalRecallParkedCars', PARKED_CARS_DEFAULT);
export const frontLeavesOn = (): boolean => flagOn('frontLeaves', 'FRONT_LEAVES', '__canalRecallFrontLeaves', true);
export const streetPostsOn = (): boolean => flagOn('streetPosts', 'STREET_POSTS', '__canalRecallStreetPosts', true);
export const streetBinsOn = (): boolean => flagOn('streetBins', 'STREET_BINS', '__canalRecallStreetBins', true);
export const hangingLightsOn = (): boolean => flagOn('hangingLights', 'HANGING_LIGHTS', '__canalRecallHangingLights', true);
export const roadCoversOn = (): boolean => flagOn('roadCovers', 'ROAD_COVERS', '__canalRecallRoadCovers', true);
export const frontGreensOn = (): boolean => flagOn('frontGreens', 'FRONT_GREENS', '__canalRecallFrontGreens', FRONT_GREENS_DEFAULT);

export interface StreetItem { model: string; paint: CarPaint; lng: number; lat: number; yaw: number; scale?: number; /** Metres over the ground. */ z?: number }
/** Radius, fade start and full-shape distance, metres. */
export interface StreetRange { radius: number; fade: number; near: number }
export interface StreetSet {
  name: string; extract: string; order: number; roughness: number;
  /** Draw all items as one mesh: fewer draws where few items share a model. */
  merged?: boolean;
  /** Its plants take the shapes and picture of the free models (freePlants/pack.ts). */
  freePlants?: boolean;
  /** Lies flat on the ground: drawn over the surface it is in. */
  flat?: boolean;
  /** A touch screen keeps fewer. */
  range: { desktop: StreetRange; touch: StreetRange };
  /** The paving's plane over the relief the items stand on. */
  lift: number;
  decode(key: string, tile: any): StreetItem[];
  mesh(model: string, lo: boolean): CarMesh;
  /** How far a street lamp's light hangs under the item's own height (evening and night, rendererShared/streetLights.ts). */
  lampDrop?: number;
  /** The dark patch: length along the item, depth, and its middle's distance along the item's +y. Nothing stands in for a shadow without it. */
  shade?(model: string): readonly [number, number, number];
}
export const PARKED_CARS: StreetSet = {
  name: 'parked-cars', extract: PARKED_CARS_EXTRACT, order: 34, roughness: 0.42, lift: ROAD_LIFT.parking,
  range: { desktop: { radius: 190, fade: 150, near: 32 }, touch: { radius: 120, fade: 90, near: 18 } },
  decode: decodeTile, mesh: (m, lo) => carModel(m as CarModelId, lo),
  shade: m => { const s = CAR_SHAPES[m as CarModelId]; return [s.length, s.width, 0]; },
};
export const FRONT_GREENS: StreetSet = {
  name: 'front-greens', extract: FRONT_GREENS_EXTRACT, freePlants: true, order: 35, roughness: 0.85, merged: true, lift: SIDEWALK_TOP,
  range: { desktop: { radius: 120, fade: 90, near: 26 }, touch: { radius: 75, fade: 55, near: 14 } },
  decode: decodeGreens, mesh: (m, lo) => greenModel(m as GreenModelId, lo), shade: m => GREEN_SHADE[m as GreenModelId],
};
export const FRONT_LEAVES: StreetSet = {
  name: 'front-leaves', extract: FRONT_LEAVES_EXTRACT, freePlants: true, order: 35, roughness: 0.85, lift: SIDEWALK_TOP,
  range: { desktop: { radius: 120, fade: 90, near: 22 }, touch: { radius: 70, fade: 50, near: 12 } },
  decode: decodeLeaves, mesh: (m, lo) => tuftModel(m as Tuft, lo),
};
export const STREET_POSTS: StreetSet = {
  name: 'street-posts', extract: STREET_POSTS_EXTRACT, order: 34, roughness: 0.6, lift: SIDEWALK_TOP,
  range: { desktop: { radius: 130, fade: 100, near: 18 }, touch: { radius: 80, fade: 60, near: 10 } },
  decode: decodePosts, mesh: (_m, lo) => postMesh(lo), shade: () => POST_SHADE,
};
export const STREET_BINS: StreetSet = {
  name: 'street-bins', extract: STREET_BINS_EXTRACT, order: 34, roughness: 0.55, lift: SIDEWALK_TOP,
  range: { desktop: { radius: 120, fade: 90, near: 20 }, touch: { radius: 75, fade: 55, near: 12 } },
  decode: decodeBins, mesh: (m, lo) => binMesh(m as BinId, lo), shade: m => binShade(m as BinId),
};
/** `merged`: a wire for each length would be a draw of its own. */
export const HANGING_LIGHTS: StreetSet = {
  name: 'hanging-lights', extract: HANGING_LIGHTS_EXTRACT, order: 34, roughness: 0.6, merged: true, lift: 0,
  range: { desktop: { radius: 150, fade: 110, near: 26 }, touch: { radius: 90, fade: 65, near: 14 } },
  decode: decodeLights, mesh: lightMesh, lampDrop: 0.36,
};
export const ROAD_COVERS: StreetSet = {
  name: 'road-covers', extract: ROAD_COVERS_EXTRACT, order: 33, roughness: 0.7, flat: true, lift: 0,
  range: { desktop: { radius: 70, fade: 50, near: 16 }, touch: { radius: 45, fade: 30, near: 9 } },
  decode: decodeCovers, mesh: coverMesh,
};
export const MIN_ZOOM = 16;
/** The free plants' picture's last texel is white: what our own models point at. */
const WHITE_UV = 0.999;
export const REBUILD_M = 15;

interface Placed { item: StreetItem; x: number; y: number }
/** The items to draw round (x, y): those within `radius`, the nearest in full shape. */
export function itemsRound(items: readonly { x: number; y: number }[], x: number, y: number, range: { radius: number; near: number }): { near: number[]; far: number[] } {
  const near: number[] = [], far: number[] = [];
  items.forEach((c, i) => { const d = Math.hypot(c.x - x, c.y - y); if (d <= range.near) near.push(i); else if (d <= range.radius) far.push(i); });
  return { near, far };
}

export class StreetLifeLayer {
  readonly debug = { ready: false, tiles: 0, items: 0, draws: 0, triangles: 0, near: 0, far: 0, rebuilds: 0, buildMs: 0 };
  private readonly scene: any; private readonly transform: any; private readonly origin: any; private readonly scale: number;
  private readonly range: StreetRange;
  private unregister: (() => void) | null = null;
  private base = ''; private listed = new Set<string>(); private packs: TilePackReader | null = null;
  /** null: asked for, not here yet. */
  private readonly tiles = new Map<string, StreetItem[] | null>();
  private items: Placed[] = [];
  /** A tile's items with their place in the layer, worked out once. */
  private readonly placed = new WeakMap<StreetItem[], Placed[]>();
  private readonly heights = new GroundHeights();
  private readonly geometries = new Map<string, any>(); private material: any = null; private patch: any = null; private patchMaterial: any = null;
  private meshes: any[] = []; private culls: InstanceCull[] = [];
  private readonly rider: { value: any }; private builtAt: [number, number] | null = null; private suspended = false;
  private groundBase: ((p: [number, number]) => number | undefined) | null = null;
  private pack: PlantPack | null = null;
  private readonly wait = new GroundWait(() => { this.rebuilds.request('ground'); this.cameraMap.triggerRepaint?.(); });
  private readonly rebuilds: RebuildCoalescer; private readonly clip: any; private readonly frustum: any;

  constructor(private readonly set: StreetSet, private readonly cameraMap: any, private readonly mercator: any, private readonly opts: { sharedFrame?: any; camera?: any; rider?: () => [number, number] | null } = {}) {
    const { THREE } = W().CanalRecallThree;
    this.range = W().matchMedia?.('(pointer: coarse)')?.matches ? set.range.touch : set.range.desktop;
    this.scene = new THREE.Group(); this.scene.name = set.name;
    this.origin = mercator.MercatorCoordinate.fromLngLat([4.9, 52.37], 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.rider = { value: new THREE.Vector2(0, 0) }; this.clip = new THREE.Matrix4(); this.frustum = new THREE.Frustum();
    this.rebuilds = new RebuildCoalescer(() => this.rebuild(), undefined, extrasRebuildSync());
    this.unregister = opts.sharedFrame?.register(set.name, {
      root: this.scene, lateRoot: () => this.scene, mercatorFromLocal: () => this.transform.elements, beforeRender: (ctx: any) => this.beforeRender(ctx),
    }, { order: set.order }) ?? null;
  }
  async load(extractPath: string): Promise<void> {
    if (!extractPath.endsWith('/amsterdam')) return;
    try {
      this.base = `${extractPath}/${this.set.extract}`;
      if (this.set.freePlants && freePlantsOn('beds')) this.pack ??= await loadPack(extractPath);
      const res = await fetch(new URL(`${this.base}/index.json`, location.href));
      if (!res.ok) return;
      const index = await res.json() as { version: number; tiles: string[]; pack?: number };
      if (index.version !== 1 || !Array.isArray(index.tiles)) throw new Error('Invalid extract');
      if (index.pack) this.packs = new TilePackReader(index.pack, f => this.fetchJson(f));
      this.listed = new Set(index.tiles); this.debug.ready = true;
      this.rebuilds.request(); this.cameraMap.triggerRepaint?.();
    } catch (error) { console.warn(`${this.set.name} unavailable.`, error); }
  }
  setGroundBase(fn: ((p: [number, number]) => number | undefined) | null): void { this.groundBase = fn; this.refreshGroundBases(); }
  refreshGroundBases(): void { this.heights.reset(); if (this.debug.ready) { this.builtAt = null; this.rebuilds.request(); } }
  setSuspended(v: boolean): void { const was = this.suspended; this.suspended = !!v; if (was && !v) this.rebuilds.request(); }
  remove(): void {
    this.unregister?.(); this.unregister = null; this.rebuilds.cancel(); this.wait.cancel(); this.clear();
    for (const g of this.geometries.values()) g.dispose(); this.geometries.clear();
    this.patch?.dispose(); this.material?.dispose(); this.patchMaterial?.dispose(); this.patch = this.material = this.patchMaterial = null;
  }

  private async fetchJson(file: string): Promise<unknown> {
    const res = await fetch(new URL(`${this.base}/${file}`, location.href));
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  }
  private local(lng: number, lat: number): [number, number] {
    const p = this.mercator.MercatorCoordinate.fromLngLat([lng, lat], 0);
    return [(p.x - this.origin.x) / this.scale, -(p.y - this.origin.y) / this.scale];
  }
  private centre(): { lng: number; lat: number; at: [number, number] } | null {
    const cam = this.opts.camera ?? this.cameraMap?.api, view = cam?.center?.() ?? this.cameraMap?.getCenter?.();
    const c = radiusCentre(this.opts.rider?.() ?? null, view ? { lng: view.lng, lat: view.lat } : { lng: NaN, lat: NaN });
    return Number.isFinite(c[0]) && Number.isFinite(c[1]) ? { lng: c[0], lat: c[1], at: this.local(c[0], c[1]) } : null;
  }
  private beforeRender(ctx: any): boolean {
    this.debug.draws = this.debug.triangles = 0;
    if (!this.debug.ready || this.suspended || ctx.zoom < MIN_ZOOM) return false;
    const c = this.centre();
    if (c) {
      this.rider.value.set(c.at[0], c.at[1]);
      if (!this.builtAt || Math.hypot(c.at[0] - this.builtAt[0], c.at[1] - this.builtAt[1]) > REBUILD_M) this.rebuilds.request();
    }
    this.clip.multiplyMatrices(ctx.clipFromWorld, ctx.worldFromMercator).multiply(this.transform);
    for (const cull of this.culls) {
      cull.update(this.clip, this.frustum);
      const n = cull.mesh.count; cull.mesh.visible = n > 0;
      if (n > 0) { this.debug.draws++; this.debug.triangles += n * cull.mesh.geometry.userData.triangles; }
    }
    for (const m of this.meshes) if (m.userData.merged) { this.debug.draws++; this.debug.triangles += m.geometry.userData.triangles; }
    return this.debug.draws > 0;
  }
  /** Ask for the tiles in reach and forget those well behind; true when every one in reach is here. */
  private stream(lng: number, lat: number): boolean {
    const [x, y] = toLocal(lng, lat), r = this.range.radius + REBUILD_M, wanted = new Set<string>();
    for (const dx of [-r, 0, r]) for (const dy of [-r, 0, r]) { const k = tileKeyAt(x + dx, y + dy); if (this.listed.has(k)) wanted.add(k); }
    for (const k of this.tiles.keys()) {
      const [i, j] = k.split('_').map(Number);
      if (!wanted.has(k) && this.tiles.get(k) && Math.hypot((i + 0.5) * CAR_TILE_M - x, (j + 0.5) * CAR_TILE_M - y) > 2.5 * CAR_TILE_M) this.tiles.delete(k);
    }
    let all = true;
    for (const k of wanted) {
      if (this.tiles.has(k)) { all &&= this.tiles.get(k) !== null; continue; }
      all = false; this.tiles.set(k, null);
      void (this.packs?.tile(k) ?? this.fetchJson(`${k}.json`))
        .then((t: unknown) => { this.tiles.set(k, this.set.decode(k, t)); this.builtAt = null; this.rebuilds.request(); this.cameraMap.triggerRepaint?.(); })
        // Asked again on a later rebuild.
        .catch(() => { this.tiles.delete(k); });
    }
    this.items = [...wanted].flatMap(k => {
      const tile = this.tiles.get(k); if (!tile) return [];
      let at = this.placed.get(tile);
      if (!at) this.placed.set(tile, at = tile.map(item => { const [x, y] = this.local(item.lng, item.lat); return { item, x, y }; }));
      return at;
    });
    this.debug.tiles = this.tiles.size; this.debug.items = this.items.length;
    return all;
  }
  private clear(): void { for (const m of this.meshes) { this.scene.remove(m); if (m.userData.merged) m.geometry.dispose(); else m.dispose?.(); } this.meshes = []; this.culls = []; }
  /** The item's shape: the free model's where it has one, else our own (whose texture coordinate is the picture's white corner). */
  private shape(id: string, lo: boolean): CarMesh & { uvs?: Float32Array } { const t: PlantMesh | undefined = this.pack?.meshes.get(`${id}/${lo ? 'far' : 'near'}`); return t ?? this.set.mesh(id, lo); }
  private uvsOf(m: CarMesh & { uvs?: Float32Array }): Float32Array { return m.uvs ?? new Float32Array(m.positions.length / 3 * 2).fill(WHITE_UV); }
  private geometry(id: string, lo: boolean): any {
    const key = `${id}${lo ? '-lo' : ''}`, hit = this.geometries.get(key); if (hit) return hit;
    const { THREE } = W().CanalRecallThree, m = this.shape(id, lo), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3)); g.setAttribute('color', new THREE.BufferAttribute(m.colours, 3));
    if (this.pack) g.setAttribute('uv', new THREE.BufferAttribute(this.uvsOf(m), 2));
    g.computeBoundingSphere(); g.userData.triangles = m.triangles; this.geometries.set(key, g);
    return g;
  }
  private materials(THREE: any): void {
    if (this.material) return;
    const { radius, fade } = this.range, pack = this.pack;
    const dither = (m: any, key: string, paint: boolean) => {
      m.onBeforeCompile = (s: any) => {
        s.uniforms.uItemRider = this.rider;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n#ifdef USE_INSTANCING\n#define ITEM_AT instanceMatrix[3].xy\n#else\n#define ITEM_AT position.xy\n#endif\nuniform vec2 uItemRider;\nvarying float vItemFade;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>\nvItemFade = clamp((${radius.toFixed(1)} - distance(ITEM_AT, uItemRider)) / ${(radius - fade).toFixed(1)}, 0.0, 1.0);`);
        if (paint) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
 vColor.rgb = mix(color.rgb, instanceColor.rgb, step(0.98, color.r) * step(color.g, 0.02) * step(0.98, color.b));
#endif`);
        if (pack) s.fragmentShader = calmFar(s.fragmentShader);
        if (pack && paint) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', KEEP_NORMAL(THREE.ShaderChunk.normal_fragment_begin));
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vItemFade;')
          .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
 if (vItemFade < 0.999 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) >= vItemFade) discard;`);
      };
      m.customProgramCacheKey = () => key;
      return m;
    };
    this.material = softLeafEdges(dither(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: this.set.roughness, metalness: 0, vertexColors: true, ...(pack ? { map: packTexture(THREE, pack), alphaTest: 0.4 } : {}), ...(this.set.flat ? { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 } : {}) }), `canal-street-life-${radius}-${fade}${pack ? '-kit' : ''}`, true));
    this.patchMaterial = dither(new THREE.MeshBasicMaterial({ color: '#0c0d10', transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 }), `canal-street-life-patch-${radius}-${fade}`, false);
    // The patch: dark under the body, gone a hand's breadth outside it (alpha in the vertex colour).
    const inner = 0.40, outer = 0.60, pos: number[] = [], col: number[] = [], ring = (s: number): [number, number][] => [[-s, -s], [s, -s], [s, s], [-s, s]];
    const a = ring(inner), b = ring(outer), add = (p: [number, number], alpha: number) => { pos.push(p[0], p[1], 0); col.push(1, 1, 1, alpha); };
    for (const k of [0, 1, 2, 0, 2, 3]) add(a[k], 0.72);
    for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; add(b[k], 0); add(b[n], 0); add(a[n], 0.72); add(b[k], 0); add(a[n], 0.72); add(a[k], 0.72); }
    this.patch = new THREE.BufferGeometry();
    this.patch.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); this.patch.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 4));
    this.patch.computeBoundingSphere(); this.patch.userData.triangles = pos.length / 9;
  }
  private foot(item: StreetItem): number { return (this.heights.at(item, this.groundBase) ?? 0) + this.set.lift + (item.z ?? 0); }
  /** All items as one mesh, in place. */
  private merge(THREE: any, near: readonly number[], far: readonly number[]): void {
    const parts = [...near.map(i => ({ i, lo: false })), ...far.map(i => ({ i, lo: true }))].map(({ i, lo }) => ({ ...this.items[i], m: this.shape(this.items[i].item.model, lo) }));
    const size = parts.reduce((n, p) => n + p.m.positions.length, 0);
    if (!size) return;
    const pos = new Float32Array(size), nor = new Float32Array(size), col = new Float32Array(size), uvs = this.pack ? new Float32Array(size / 3 * 2) : null, paint = new THREE.Color();
    let at = 0;
    for (const { item, x, y, m } of parts) {
      const c = Math.cos(item.yaw), s = Math.sin(item.yaw), k = item.scale ?? 1, z = this.foot(item), { positions: p, normals: n, colours } = m;
      uvs?.set(this.uvsOf(m), at / 3 * 2); col.set(colours, at); paint.set(CAR_PAINTS[item.paint]);
      for (let v = 0; v < p.length; v += 3) {
        const o = at + v;
        pos[o] = x + (p[v] * c - p[v + 1] * s) * k; pos[o + 1] = y + (p[v] * s + p[v + 1] * c) * k; pos[o + 2] = z + p[v + 2] * k;
        nor[o] = n[v] * c - n[v + 1] * s; nor[o + 1] = n[v] * s + n[v + 1] * c; nor[o + 2] = n[v + 2];
        if (col[o] > 0.98 && col[o + 1] < 0.02 && col[o + 2] > 0.98) { col[o] = paint.r; col[o + 1] = paint.g; col[o + 2] = paint.b; }
      }
      at += p.length;
    }
    const g = new THREE.BufferGeometry(), mesh = new THREE.Mesh(g, this.material);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (uvs) g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.userData.triangles = size / 9; mesh.name = `${this.set.name}/all`; mesh.userData.merged = true;
    mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = !!this.opts.sharedFrame;
    this.scene.add(mesh); this.meshes.push(mesh);
  }
  private rebuild(): void {
    if (!this.debug.ready || this.suspended) return;
    const t0 = performance.now(), c = this.centre();
    if (!c || (this.cameraMap.getZoom?.() ?? 20) < MIN_ZOOM) { this.clear(); this.builtAt = null; return; }
    this.stream(c.lng, c.lat); this.clear(); this.builtAt = c.at;
    const { THREE } = W().CanalRecallThree; this.materials(THREE);
    const picked = itemsRound(this.items, c.at[0], c.at[1], this.range);
    const left: StreetItem[] = [], known = (ids: number[]) => !this.groundBase ? ids : ids.filter(i => { const { item } = this.items[i], ok = this.heights.at(item, this.groundBase) !== undefined; if (!ok) left.push(item); return ok; });
    const near = known(picked.near), far = known(picked.far);
    this.wait.check(left, () => this.groundBase);
    const groups = new Map<string, { id: string; lo: boolean; items: number[] }>();
    for (const [list, lo] of [[near, false], [far, true]] as const) for (const i of list) {
      const id = this.items[i].item.model, key = `${id}${lo ? '-lo' : ''}`;
      (groups.get(key) ?? groups.set(key, { id, lo, items: [] }).get(key)!).items.push(i);
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 0, 1), pos = new THREE.Vector3(), size = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
    const place = (mesh: any, items: number[], patch: boolean) => {
      items.forEach((i, j) => {
        const { item, x, y } = this.items[i], k = item.scale ?? 1, [length, depth, off] = this.set.shade?.(item.model) ?? [0, 0, 0], o = patch ? off * k : 0;
        pos.set(x - Math.sin(item.yaw) * o, y + Math.cos(item.yaw) * o, this.foot(item) + (patch ? 0.012 : 0)); q.setFromAxisAngle(up, item.yaw);
        if (patch) size.set(length * k, depth * k, 1); else size.set(k, k, k);
        mesh.setMatrixAt(j, m4.compose(pos, q, size)); if (!patch) mesh.setColorAt(j, col.set(CAR_PAINTS[item.paint]));
      });
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = !patch && !!this.opts.sharedFrame;
      this.scene.add(mesh); this.meshes.push(mesh); this.culls.push(new InstanceCull(THREE, mesh, { castShadow: false }));
    };
    const all = [...near, ...far];
    if (this.set.lampDrop) this.opts.sharedFrame?.streetLights?.set(this.set.name, all.filter(i => this.items[i].item.model === 'lamp').map(i => {
      const { item, x, y } = this.items[i], z = this.foot(item); return { x, y, z: z - this.set.lampDrop!, ground: z - (item.z ?? 0) };
    }));
    if (all.length && this.set.shade) { const m = new THREE.InstancedMesh(this.patch, this.patchMaterial, all.length); m.name = `${this.set.name}/shade`; m.renderOrder = -1; place(m, all, true); }
    if (this.set.merged) this.merge(THREE, near, far);
    else for (const [key, g] of groups) { const m = new THREE.InstancedMesh(this.geometry(g.id, g.lo), this.material, g.items.length); m.name = `${this.set.name}/${key}`; place(m, g.items, false); }
    Object.assign(this.debug, { near: near.length, far: far.length, rebuilds: this.debug.rebuilds + 1, buildMs: +(performance.now() - t0).toFixed(2) });
    this.cameraMap.triggerRepaint?.();
  }
}
