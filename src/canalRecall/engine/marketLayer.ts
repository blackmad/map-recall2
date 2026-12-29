// Street markets in the ride (lane markets-20261114): the Albert Cuypmarkt and the Ten Katemarkt as rows of stalls.
// Kit: src/canalRecall/markets/stallKit.ts; placer: src/canalRecall/markets/placer.ts; data:
// <extract>/markets/market-lines.json (the integrator copies scripts/data/markets/market-lines.json there;
// scripts/markets/build-lines.ts measures it). Registers one object with the shared frame like
// street-furniture-source.js: one InstancedMesh per kit part (frame, plain roof, striped roof, six goods kinds, van) for
// every market within MARKET_RADIUS_M of the rider, one shared vertex-colour material whose magenta faces take the
// instance colour, per-instance frustum culling (rendererShared/instanceCull.ts).
//
// Flag: on by default since the 12-12 A/B round (MARKETS_DEFAULT); `?markets=0` is the kill switch and wins over the
// default. Off, nothing is constructed or fetched, so the ride is byte-identical.
//
// Day and time (marketSchedule): every market stands on every ride, whatever the clock says (David, 2026-12-22: most
// riders never met one). `?marketDay=now` brings the Amsterdam clock back: a market then stands only while the register
// says it trades, with bare frames in the hours before. `?marketDay=Sa` (or `Mo@8.5`) applies that day's hours.
//
// Detail (lane markets-always-20261222): stalls within NEAR_M of the rider draw their look's close-up goods (NEAR_LOOKS),
// the rest the kit's plain blocks. All goods are one batched draw (marketGoodsBatch.ts).
//
// Lane market-stalls-20261120 added the Dappermarkt, the Westerstraat and Noordermarkt Monday markets and the
// Lindenmarkt to the same lines file; nothing here changed but the schedule.
import { LeftOutWait, onKnownGround } from '../rendererShared/knownGround';
import { PixelRelease, paintedTexture, releasesPixels } from '../rendererShared/pixelRelease';
import { InstanceCull } from '../rendererShared/instanceCull';
import { parseMarketDay, placeAll, type MarketInstance, type MarketLinesFile, type MarketSchedule } from '../markets/placer';
import { hallenInstances } from '../markets/hallenEntrance';
import { shedInstances } from '../markets/waterlooSheds';
import { MARKET_MODELS, NEAR_LOOKS } from '../markets/marketModels';
import { GoodsBatch } from './marketGoodsBatch';
import { MARKET_PART_IDS, type MarketMesh, type MarketPartId } from '../markets/stallKit';
import { ATLAS_H, ATLAS_W, paintSigns, signOffset, type SignMesh } from '../markets/stallSigns';

const W = () => globalThis as any;
/** Markets show by default (12-12 A/B round), at every hour (marketSchedule); `?markets=0` still turns them off. */
export const MARKETS_DEFAULT = true;
export function marketsFlag(search: string = W().location?.search ?? ''): boolean {
  const v = new URLSearchParams(search).get('markets');
  if (v === '0') return false;
  if (v === '1') return true;
  return MARKETS_DEFAULT;
}
/** The schedule the layer places with: null (every market open) unless `?marketDay=` asks for a day or for `now`. */
export function marketSchedule(search: string = W().location?.search ?? '', now?: () => Date): MarketSchedule {
  return parseMarketDay(new URLSearchParams(search).get('marketDay'), now);
}
const ORIGIN: [number, number] = [4.9, 52.37];
/** Scale for the market stall sign sheet (`512 × 1328` by default: 3.45 MB RGBA+mips instead of 13.8 MB at `1024 × 2656`, `?marketSignScale=1` restores 1.0). */
export function marketSignScaleFromSearch(search: string = W().location?.search ?? ''): number {
  const raw = new URLSearchParams(search).get('marketSignScale');
  if (raw !== null && raw !== '') {
    const n = Number(raw);
    if (Number.isFinite(n) && n >= 0.25 && n <= 2) return n;
  }
  return 0.5;
}
/** Markets draw from this zoom, within this distance of the rider (from the market's nearest stall). */
export const MARKET_MIN_ZOOM = 15.5;
export const MARKET_RADIUS_M = 600;
/** Same lift as street furniture over the relief (models.ts RIDE_BASE_LIFT_M): the pavement planes sit ~0.14 m up. */
export const MARKET_BASE_LIFT_M = 0.15;
/** Stalls this near the rider draw their close-up goods; a touch screen sees fewer pixels of them and has less to spend. */
export const NEAR_M = { desktop: 42, touch: 26 } as const;
/** At most this many of them: a street shows about forty stalls within NEAR_M, a square packed with rows over a hundred. */
export const NEAR_STALLS = { desktop: 48, touch: 20 } as const;
/** The distance the close-up goods reach: `most`, or as far as the nearest `stalls` of them. */
export function nearReach(distances: readonly number[], most: number, stalls: number): number {
  const within = distances.filter(d => d < most);
  return within.length <= stalls ? most : within.sort((a, b) => a - b)[stalls];
}
/** The near set is chosen again after this much riding. */
export const NEAR_STEP_M = 3;
/** Minimum interval between ground re-bases of a built market (ms). */
export const REBASE_MS = 1000;

/** Instances grouped by kit part: one instanced draw each. */
export function groupByPart(instances: readonly MarketInstance[]): Map<MarketPartId, MarketInstance[]> {
  const out = new Map<MarketPartId, MarketInstance[]>();
  for (const i of instances) (out.get(i.part) ?? out.set(i.part, []).get(i.part)!).push(i);
  return out;
}

export class MarketLayer {
  private scene: any; private transform: any; private unregister: (() => void) | null = null;
  private groundBase: ((p: [number, number]) => number | null | undefined) | null = null;
  private instances: MarketInstance[] = []; private markets: { id: string; lng: number; lat: number; r: number }[] = [];
  private meshes: any[] = []; private culls: InstanceCull[] = []; private geometries = new Map<MarketPartId, any>(); private material: any = null; private signs: any = null;
  private goods: GoodsBatch | null = null; private goodsAt: [number, number][] = []; private nearAt: [number, number] | null = null;
  private readonly nearM: number; private readonly nearStalls: number; private stands: [number, number][] = [];
  private suspended = false; private builtFor = ''; private origin: any; private scale = 1;
  private readonly clipFromLocal: any; private readonly frustum: any;
  readonly debug = { draws: 0, instances: 0, triangles: 0, stalls: 0, markets: [] as string[], buildMs: 0 };
  constructor(private readonly cameraMap: any, private readonly mercator: any, private readonly opts: { sharedFrame?: any; rider?: () => [number, number] | null } = {}) {
    const { THREE } = W().CanalRecallThree;
    const screen = W().matchMedia?.('(pointer: coarse)')?.matches ? 'touch' : 'desktop';
    this.nearM = NEAR_M[screen]; this.nearStalls = NEAR_STALLS[screen];
    this.scene = new THREE.Group(); this.scene.name = 'markets';
    this.origin = mercator.MercatorCoordinate.fromLngLat(ORIGIN, 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.clipFromLocal = new THREE.Matrix4(); this.frustum = new THREE.Frustum();
    this.unregister = opts.sharedFrame?.register('markets', {
      root: this.scene, lateRoot: () => this.scene, mercatorFromLocal: () => this.transform.elements,
      onContextRestored: () => this.pixels.restore(),
      beforeRender: (ctx: any) => {
        const on = !this.suspended && ctx.zoom >= MARKET_MIN_ZOOM && this.meshes.length > 0;
        if (this.goods) this.goods.mesh.visible = on && this.goods.size > 0;
        if (!on) { this.debug.draws = 0; this.debug.triangles = 0; return false; }
        this.clipFromLocal.multiplyMatrices(ctx.clipFromWorld, ctx.worldFromMercator).multiply(this.transform);
        let draws = 0, triangles = 0;
        for (const c of this.culls) { c.update(this.clipFromLocal, this.frustum); const n = c.mesh.count; c.mesh.visible = n > 0; if (n > 0) { draws++; triangles += n * c.mesh.geometry.userData.triangles; } }
        // The goods cull themselves while they draw: counted whole.
        if (this.goods?.mesh.visible) { draws++; triangles += this.goods.shown(); }
        this.debug.draws = draws; this.debug.triangles = triangles;
        return true;
      },
    }, { order: 33 }) ?? null;
  }
  async load(extractPath: string): Promise<void> {
    if (!extractPath.endsWith('/amsterdam')) return;
    try {
      const r = await fetch(new URL(`${extractPath}/markets/market-lines.json`, W().location.href));
      if (!r.ok) return;
      const file = await r.json() as MarketLinesFile;
      if (file.version !== 1 || !Array.isArray(file.markets)) throw Error('Invalid market lines');
      this.instances = [...placeAll(file, marketSchedule()).instances, ...hallenInstances(), ...shedInstances()];
      this.markets = file.markets.map(m => {
        const pts = m.sides.flatMap(s => s.kerb), lng = pts.reduce((a, p) => a + p[0], 0) / pts.length, lat = pts.reduce((a, p) => a + p[1], 0) / pts.length;
        const r = Math.max(...pts.map(p => Math.hypot((p[0] - lng) * 111320 * Math.cos(lat * Math.PI / 180), (p[1] - lat) * 110540)));
        return { id: m.id, lng, lat, r };
      });
      this.update();
    } catch (error) { console.warn('Markets unavailable.', error); }
  }
  setGroundBase(fn: ((p: [number, number]) => number | null | undefined) | null): void { this.groundBase = fn; this.rebase = true; this.update(); }
  /** New relief or decks: re-base on the next update, at most once every REBASE_MS (ground revisions come in bursts). */
  refreshGroundBases(): void { this.rebase = true; }
  private rebase = false; private builtAt = -Infinity; private readonly waiting = new LeftOutWait(); private askedAt = -Infinity;
  setSuspended(v: boolean): void { this.suspended = !!v; if (!v) this.update(); }
  remove(): void { this.unregister?.(); this.unregister = null; this.clear(); if (this.goods) { this.scene.remove(this.goods.mesh); this.goods.dispose(); this.goods = null; } for (const g of this.geometries.values()) g.dispose(); this.geometries.clear(); this.material?.dispose(); this.material = null; this.signs?.map?.dispose(); this.signs?.dispose(); this.signs = null; }
  /** Per frame or on move: (re)build when the set of markets near the rider changes. */
  update(): void {
    if (this.suspended || !this.instances.length) return;
    const c = this.opts.rider?.() ?? (() => { const v = this.cameraMap.getCenter?.(); return v ? [v.lng, v.lat] as [number, number] : null; })();
    if (c) this.chooseNear(c);
    if (this.goods?.step()) this.cameraMap.triggerRepaint?.();
    const near = c ? this.markets.filter(m => Math.hypot((m.lng - c[0]) * 111320 * Math.cos(m.lat * Math.PI / 180), (m.lat - c[1]) * 110540) <= m.r + MARKET_RADIUS_M) : [];
    const key = near.map(m => m.id).join(','), now = performance.now();
    if (key === this.builtFor && !this.rebase && now - this.askedAt >= REBASE_MS) { this.askedAt = now; this.rebase = this.waiting.arrived(this.groundBase); }
    if (key === this.builtFor && !(this.rebase && key && now - this.builtAt >= REBASE_MS)) return;
    this.builtFor = key; this.rebase = false; this.builtAt = now; this.build(new Set(key ? key.split(',') : []));
  }
  private clear(): void { for (const m of this.meshes) { this.scene.remove(m); m.dispose?.(); } this.meshes = []; this.culls = []; this.goodsAt = []; this.nearAt = null; }
  /** Give each stall its close-up or its plain goods by its distance to the rider. */
  private chooseNear(c: [number, number], force = false): void {
    const kx = 111320 * Math.cos(c[1] * Math.PI / 180), far = (p: readonly [number, number]) => Math.hypot((p[0] - c[0]) * kx, (p[1] - c[1]) * 110540);
    if (!force && this.nearAt && far(this.nearAt) < NEAR_STEP_M) return;
    this.nearAt = c;
    const reach = nearReach(this.stands.map(far), this.nearM, this.nearStalls);
    this.goods?.choose(this.goodsAt.map(p => far(p) < reach));
  }
  private readonly pixels = new PixelRelease(releasesPixels());
  /** The lettered boards: one texture, each instance's cell in the red and green of its colour (stallSigns.ts signOffset). */
  private signMaterialOf(THREE: any): any {
    if (this.signs) return this.signs;
    const scale = marketSignScaleFromSearch();
    const map = paintedTexture(THREE, this.pixels, () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(ATLAS_W * scale));
      canvas.height = Math.max(1, Math.round(ATLAS_H * scale));
      const ctx = canvas.getContext('2d')!;
      if (scale !== 1) ctx.scale(scale, scale);
      paintSigns(ctx);
      return canvas;
    }); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.8, metalness: 0, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -14 });
    m.onBeforeCompile = (shader: any) => { shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>',
      '#ifdef USE_INSTANCING_COLOR\n vColor.rgb = vec3(1.0);\n vMapUv += vec2(instanceColor.r, -instanceColor.g);\n#endif'); };
    m.customProgramCacheKey = () => 'canal-market-signs';
    return (this.signs = m);
  }
  private materialOf(THREE: any): any {
    if (this.material) return this.material;
    // As street-furniture-source.js furnitureMaterial: vertex colours, magenta faces take the instance colour, pulled
    // ahead of the ground layers' polygon offsets.
    const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, metalness: 0, flatShading: true, vertexColors: true, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
    m.onBeforeCompile = (shader: any) => { shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>',
      '#include <color_vertex>\n float mkSlot = step(0.98, color.r) * step(color.g, 0.02) * step(0.98, color.b);\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb = mix(color.rgb, instanceColor.rgb, mkSlot);\n#endif\n#ifdef USE_BATCHING_COLOR\n vColor.rgb = mix(color.rgb, getBatchingColor(getIndirectIndex(gl_DrawID)).rgb, mkSlot);\n#endif'); };
    m.customProgramCacheKey = () => 'canal-markets';
    return (this.material = m);
  }
  private geometryOf(THREE: any, id: MarketPartId): any {
    let g = this.geometries.get(id);
    if (g) return g;
    const mesh: MarketMesh & Partial<Pick<SignMesh, 'uvs'>> = MARKET_MODELS[id]();
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(mesh.positions, 3));
    if (mesh.uvs) g.setAttribute('uv', new THREE.BufferAttribute(mesh.uvs, 2)); else g.setAttribute('color', new THREE.BufferAttribute(mesh.colours, 3));
    g.computeVertexNormals(); g.computeBoundingSphere(); g.userData.triangles = mesh.triangles;
    this.geometries.set(id, g);
    return g;
  }
  private build(ids: Set<string>): void {
    const t0 = performance.now(), { THREE } = W().CanalRecallThree;
    this.clear(); this.waiting.clear();
    const marketOf = (stall: string) => stall.slice(0, stall.indexOf('/'));
    const standing = this.instances.filter(i => ids.has(marketOf(i.stall))), groups = groupByPart(standing);
    this.stands = [...new Map(standing.filter(i => !i.part.startsWith('shed')).map(i => [i.stall, [i.lng, i.lat] as [number, number]])).values()];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), white = new THREE.Color(1, 1, 1), col = new THREE.Color();
    const goods: MarketInstance[] = [], goodsMatrices: any[] = [];
    let instances = 0;
    for (const id of MARKET_PART_IDS) {
      const all = groups.get(id) ?? [], items = onKnownGround(all, this.groundBase); this.waiting.note(all, items, this.groundBase); if (!items.length) continue;
      const lettered = id.startsWith('sign-') || id === 'hallen-sign', detailed = !!NEAR_LOOKS[id] && !!this.opts.sharedFrame;
      const matrices = items.map(v => {
        const p = this.mercator.MercatorCoordinate.fromLngLat([v.lng, v.lat], 0);
        const z0 = this.groundBase ? (this.groundBase([v.lng, v.lat]) ?? 0) + MARKET_BASE_LIFT_M : 0;
        pos.set((p.x - this.origin.x) / this.scale, -(p.y - this.origin.y) / this.scale, z0);
        return m4.compose(pos, q.setFromAxisAngle(z, v.yaw), one).clone();
      });
      instances += items.length;
      if (detailed) { goods.push(...items); goodsMatrices.push(...matrices); continue; }
      const geometry = this.geometryOf(THREE, id);
      if (!geometry.userData.triangles) continue;
      const mesh = new THREE.InstancedMesh(geometry, lettered ? this.signMaterialOf(THREE) : this.materialOf(THREE), items.length);
      mesh.name = `markets/${id}`;
      items.forEach((v, j) => {
        mesh.setMatrixAt(j, matrices[j]);
        if (lettered) { const [u, down] = signOffset(v.sign ?? 0); mesh.setColorAt(j, col.setRGB(u, down, 0)); } else mesh.setColorAt(j, v.colour ? col.set(v.colour) : white);
      });
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = !!this.opts.sharedFrame;
      this.scene.add(mesh); this.meshes.push(mesh);
      if (!this.opts.sharedFrame) continue;
      const cull = new InstanceCull(THREE, mesh, { castShadow: id.startsWith('roof-') || id === 'trailer' });
      if (cull.shadow) { this.scene.add(cull.shadow); this.meshes.push(cull.shadow); }
      this.culls.push(cull);
    }
    if (this.goods || goods.length) {
      if (!this.goods) { this.goods = new GoodsBatch(THREE, this.materialOf(THREE)); this.scene.add(this.goods.mesh); }
      this.goods.fill(goods, goodsMatrices); this.goodsAt = goods.map(v => [v.lng, v.lat]);
    }
    const rider = this.opts.rider?.() ?? null;
    if (rider) this.chooseNear(rider, true);
    this.debug.instances = instances; this.debug.stalls = this.meshes.length ? (groups.get('stall-frame')?.length ?? 0) + (groups.get('stall-table')?.length ?? 0) + (groups.get('stall-bare')?.length ?? 0) + (groups.get('trailer')?.length ?? 0) + (groups.get('goods-coffee')?.length ?? 0) : 0;
    this.debug.markets = [...ids]; this.debug.buildMs = +(performance.now() - t0).toFixed(2);
    this.cameraMap.triggerRepaint?.();
  }
}

if (typeof window !== 'undefined') W().CanalRecallMarketsDebug = () => W().__canalMarkets?.debug ?? null;
