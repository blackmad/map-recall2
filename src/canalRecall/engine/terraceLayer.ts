// Café and restaurant terraces in the ride (lane terraces-20261114): the furniture units scripts/terraces/build.ts laid
// inside each permitted terrace polygon (terraces/placement.ts), drawn round the rider. Default off: `?terraces=1`
// (terraces/extract.ts terracesFlag; `?terraces=0`, TERRACES=0, `globalThis.__canalRecallTerraces = false` force off).
// Off, cityExtras.ts never constructs this layer: nothing is fetched, registered or drawn.
//
// Data: <extract>/terraces-v1/index.json (one file, ~2,400 terraces). Units are bucketed on a 50 m grid once at load.
// Drawing: units within RADIUS_M of the rider (the own engine's camera subject, the view centre without one), one
// InstancedMesh per model and detail level sharing one vertex-colour material; near units (NEAR_M) take the full kit
// model, the rest its low twin (table sets have three levels of their own, terraces/tableSets.ts setLevels); a screen-door dither fades units out from FADE_FROM_M to RADIUS_M (no transparency,
// no sorting). Rebuilt (coalesced, off the game frame) when the rider has moved REBUILD_M or the ground re-based.
// Stands on the own ground's riding surface like the street furniture: pavement units at RIDE_BASE_LIFT_M, units on a
// parking bay at the carriageway plane. Registered with the shared frame (order 33, after the furniture's 32).
import { PlantParts } from '../freePlants/housePlants';
import { freePlantsOn } from '../freePlants/pack';
import { RebuildCoalescer, extrasRebuildSync } from '../rendererShared/rebuildCoalescer';
import { GroundHeights } from '../rendererShared/knownGround';
import { ensureGeometryBounds } from '../rendererShared/fastBounds.ts';
import { InstanceCull } from '../rendererShared/instanceCull';
import { radiusCentre } from '../rendererShared/riderViewBox';
import { RIDE_BASE_LIFT_M } from '../streetFurniture/models';
import { TERRACES_EXTRACT, fromLocal, terracesFlag, toLocal, type TerracesExtract } from '../terraces/extract';
import { TERRACE_MODEL_IDS, terraceModel, type TerraceModelId } from '../terraces/kit';
import { TABLE_SET_IDS, flowerSpot, hashOf, setLevels, setLook, type SetLevel, type TableSetId } from '../terraces/tableSets';
import { FALLBACK_FILE, terraceFallbackFlag } from '../terraces/fallback';

const W = () => globalThis as any;
export const terraceLayerFlag = terracesFlag;
export const MIN_ZOOM = 16;
export const RADIUS_M = 150;
export const NEAR_M = 60;
/**
 * The box hedge's leaves (about 1 x 1 x 1) over the kit's planter. A third of the terraces have it; the others have feather grass or a loose row of olives
 * and bays (metres already), as photos of 2025 show: rows of one and the same hedge at every café looked made up.
 */
const HEDGE_FILL = 0, GRASS_FILL = 1, OLIVE_FILL = 2, planterFill = (seed: number): number => Math.floor(seed / 13) % 3;
/** Their troughs, by what is in them: anthracite, rusted steel, zinc. */
const TROUGHS = ['#3d3d3b', '#7d4f38', '#85867f'] as const;
const HEDGE = [0.95, 0.45, 0.46] as const, HEDGE_FOOT_M = 0.452;
/** A small geranium in a pot on a café table, metres, and the colours of their flowers, one a terrace. */
const TABLE_FLOWER = [0.17, 0.17, 0.15] as const, TABLE_BLOOMS = ['#c4283a', '#e07a9a', '#f1ece2', '#d8482f'] as const;
export const FADE_FROM_M = 110;
export const REBUILD_M = 20;
export const BUCKET_M = 50;
/** Carriageway-level units (a terrace on a parking bay): roadSurfaces ROAD_LIFT.parking (LIFT.carriageway). */
export const PARKING_LIFT_M = 0.03;
/** Bare-ground units (terraces/level.ts: no raised paving is drawn there): on the relief itself, not the pavement's 0.15 m over it. */
export const BARE_LIFT_M = 0;
/** What a unit stands over the relief, by its level. */
export const unitLiftM = (level: number): number => (level === 1 ? PARKING_LIFT_M : level === 2 ? BARE_LIFT_M : RIDE_BASE_LIFT_M);

/** One decoded unit: model index, lng/lat, yaw (radians, ccw from east), slot colour index (-1 none), level (0 pavement, 1 carriageway, 2 bare ground). */
export interface DecodedUnit { m: number; lng: number; lat: number; yaw: number; c: number; level: number; /** Metres over the street of the model's deck it stands on. */ deckM?: number; /** From the terrace's id: the look and colour of its tables and chairs. */ seed: number }

/** Per-terrace cap on table sets decoded at runtime (keeps large permits from flooding the pavement with tables, c1695b30). */
export const MAX_RUNTIME_TABLE_UNITS = 20;
const TABLE_MODELS = new Set(['set-brown', 'set-bistro', 'set-restaurant', 'set-bar', 'set-modern', 'set-wall']);

/** Every unit of the extract with its absolute lng/lat (anchor + decimetre offset in the game's local frame). */
export function decodeUnits(ex: Pick<TerracesExtract, 'terraces' | 'models'>, maxTables = MAX_RUNTIME_TABLE_UNITS): DecodedUnit[] {
  const out: DecodedUnit[] = [];
  const tableIdx = new Set<number>();
  let parasolIdx = -1;
  ex.models.forEach((name, idx) => {
    if (TABLE_MODELS.has(name)) tableIdx.add(idx);
    if (name === 'parasol') parasolIdx = idx;
  });
  for (const t of ex.terraces) {
    const seed = hashOf(t.id ?? '');
    const [ax, ay] = toLocal(t.lng, t.lat);
    const emit = (u: (typeof t.units)[number]) => {
      const [lng, lat] = fromLocal(ax + u[1] / 10, ay + u[2] / 10);
      out.push({ m: u[0], lng, lat, yaw: u[3] * Math.PI / 180, c: u[4] ?? -1, level: u[5] ?? 0, seed, ...(u[6] ? { deckM: u[6] / 100 } : {}) });
    };
    const tables = t.units.filter(u => tableIdx.has(u[0]));
    if (tables.length <= maxTables) {
      for (const u of t.units) emit(u);
      continue;
    }
    // Keep the tables nearest the terrace anchor (premises) when a permit exceeds the cap, and drop orphaned parasols.
    const keptSet = new Set([...tables].sort((a, b) => (a[1] * a[1] + a[2] * a[2]) - (b[1] * b[1] + b[2] * b[2])).slice(0, maxTables));
    const keptPos = new Set([...keptSet].map(u => `${u[1]},${u[2]}`));
    for (const u of t.units) {
      if (tableIdx.has(u[0])) { if (keptSet.has(u)) emit(u); }
      else if (u[0] === parasolIdx) { if (keptPos.has(`${u[1]},${u[2]}`)) emit(u); }
      else emit(u);
    }
  }
  return out;
}

/** One thing a place: two permits over the same café drew 137 tables inside another one (`APART_M`: closer than any two tables stand). The first stays; a parasol may stand over a table. */
export function oneAPlace(units: readonly DecodedUnit[], isTable: (m: number) => boolean): DecodedUnit[] {
  const APART_M = 0.6, LAT_M = 111_320, LNG_M = 68_000, taken = new Map<string, [number, number][]>();
  return units.filter(u => {
    const x = u.lng * LNG_M, y = u.lat * LAT_M, kind = isTable(u.m) ? 'table' : `m${u.m}`, cx = Math.floor(x), cy = Math.floor(y);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b] of taken.get(`${kind}/${cx + i}/${cy + j}`) ?? []) if (Math.hypot(a - x, b - y) < APART_M) return false;
    const key = `${kind}/${cx}/${cy}`; (taken.get(key) ?? taken.set(key, []).get(key)!).push([x, y]); return true;
  });
}

/** Units within `radiusM` of (x, y) (local metres), split near / far at `nearM`; `pos` holds each unit's local x, y. */
export function selectUnits(pos: Float64Array, buckets: Map<string, number[]>, x: number, y: number, radiusM = RADIUS_M, nearM = NEAR_M): { near: number[]; far: number[] } {
  const near: number[] = [], far: number[] = [], r2 = radiusM * radiusM, n2 = nearM * nearM;
  for (let bx = Math.floor((x - radiusM) / BUCKET_M); bx <= Math.floor((x + radiusM) / BUCKET_M); bx++)
    for (let by = Math.floor((y - radiusM) / BUCKET_M); by <= Math.floor((y + radiusM) / BUCKET_M); by++)
      for (const i of buckets.get(`${bx}_${by}`) ?? []) {
        const d2 = (pos[2 * i] - x) ** 2 + (pos[2 * i + 1] - y) ** 2;
        if (d2 <= n2) near.push(i); else if (d2 <= r2) far.push(i);
      }
  return { near, far };
}

/** The dither fade: 1 inside `from`, 0 at `to`, linear between. */
export const fadeAt = (d: number, from = FADE_FROM_M, to = RADIUS_M): number => Math.max(0, Math.min(1, (to - d) / (to - from)));

/** Default on; `?terraceMerge=0` (or the global false) draws an InstancedMesh per model and level as before. */
export function terraceMergeOn(): boolean {
  const g = W();
  if (typeof g.__canalRecallTerraceMerge === 'boolean') return g.__canalRecallTerraceMerge;
  return !/[?&]terraceMerge=0\b/.test(g.location?.search ?? '');
}

/** One unit to merge: its model (non-indexed triangles, vertex colours), local position, yaw and slot colour (linear RGB). */
export interface MergeUnit { model: { positions: Float32Array; colours: Float32Array }; x: number; y: number; z: number; yaw: number; slot: readonly [number, number, number] }

const normalsOf = new WeakMap<Float32Array, Float32Array>();
/** Every triangle's own normal at its three corners, worked out once a model (three's computeVertexNormals on loose triangles). */
function faceNormals(P: Float32Array): Float32Array {
  let N = normalsOf.get(P);
  if (N) return N;
  normalsOf.set(P, N = new Float32Array(P.length));
  for (let i = 0; i < P.length; i += 9) {
    const ux = P[i + 6] - P[i + 3], uy = P[i + 7] - P[i + 4], uz = P[i + 8] - P[i + 5], vx = P[i] - P[i + 3], vy = P[i + 1] - P[i + 4], vz = P[i + 2] - P[i + 5];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1;
    for (let k = i; k < i + 9; k += 3) { N[k] = x / l; N[k + 1] = y / l; N[k + 2] = z / l; }
  }
  return N;
}

/**
 * Every selected unit in one geometry (one draw): each model's triangles turned by the yaw and moved to the unit, its
 * slot colour (the kit's magenta, terraceMaterial's tSlot test) replaced by the unit's, and the unit's position per
 * vertex (`anchor`) for the distance fade. Before this a terrace pose drew one InstancedMesh per model and level:
 * 5-15 draws for a few thousand triangles (frame counts 2026-12-11).
 */
export function mergeTerraceUnits(units: readonly MergeUnit[]): { positions: Float32Array; colours: Float32Array; anchors: Float32Array; normals: Float32Array; triangles: number } {
  let n = 0;
  for (const u of units) n += u.model.positions.length / 3;
  const positions = new Float32Array(n * 3), colours = new Float32Array(n * 3), anchors = new Float32Array(n * 2), normals = new Float32Array(n * 3);
  let v = 0;
  for (const u of units) {
    const c = Math.cos(u.yaw), sn = Math.sin(u.yaw), P = u.model.positions, C = u.model.colours, N = faceNormals(P), k = P.length / 3;
    for (let i = 0; i < k; i++) {
      const a = (v + i) * 3, b = i * 3, x = P[b], y = P[b + 1];
      positions[a] = u.x + x * c - y * sn; positions[a + 1] = u.y + x * sn + y * c; positions[a + 2] = u.z + P[b + 2];
      normals[a] = N[b] * c - N[b + 1] * sn; normals[a + 1] = N[b] * sn + N[b + 1] * c; normals[a + 2] = N[b + 2];
      const slot = C[b] >= 0.98 && C[b + 1] <= 0.02 && C[b + 2] >= 0.98;
      colours[a] = slot ? u.slot[0] : C[b]; colours[a + 1] = slot ? u.slot[1] : C[b + 1]; colours[a + 2] = slot ? u.slot[2] : C[b + 2];
      anchors[(v + i) * 2] = u.x; anchors[(v + i) * 2 + 1] = u.y;
    }
    v += k;
  }
  return { positions, colours, anchors, normals, triangles: n / 3 };
}

/** What to draw for a unit: its mesh at the level for its distance, and its slot colour (sRGB hex; undefined: white). */
export function unitDrawing(u: Pick<DecodedUnit, 'm' | 'c' | 'seed'>, level: SetLevel, colours: readonly string[]): { id: TerraceModelId; look: number; level: SetLevel; colour: string | undefined; key: string } {
  const id = TERRACE_MODEL_IDS[u.m], set = (TABLE_SET_IDS as readonly string[]).includes(id);
  if (id === 'planter') { const lv = level === 'far' ? 'far' : 'near'; return { id, look: 0, level: lv, colour: TROUGHS[planterFill(u.seed)], key: `${id}-${lv}` }; }
  if (!set) { const lv = level === 'far' ? 'far' : 'near'; return { id, look: 0, level: lv, colour: u.c >= 0 ? colours[u.c] : undefined, key: `${id}-${lv}` }; }
  const { look, colour } = setLook(id as TableSetId, u.seed);
  return { id, look, level, colour, key: `${id}-${look}-${level}` };
}

export function terraceMaterial(THREE: any, rider: { value: any }, merged = false) {
  const material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, metalness: 0, flatShading: true, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
  material.onBeforeCompile = (shader: any) => {
    shader.uniforms.uTerraceRider = rider;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform vec2 uTerraceRider;\nvarying float vTerraceFade;${merged ? '\nattribute vec2 terraceAnchor;' : ''}`)
      .replace('#include <color_vertex>', `#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
 float tSlot = step(0.98, color.r) * step(color.g, 0.02) * step(0.98, color.b);
 vColor.rgb = mix(color.rgb, instanceColor.rgb, tSlot);
#endif
#ifdef USE_INSTANCING
 vTerraceFade = clamp((${RADIUS_M.toFixed(1)} - distance(instanceMatrix[3].xy, uTerraceRider)) / ${(RADIUS_M - FADE_FROM_M).toFixed(1)}, 0.0, 1.0);
#elif ${merged ? 1 : 0}
 vTerraceFade = clamp((${RADIUS_M.toFixed(1)} - distance(terraceAnchor, uTerraceRider)) / ${(RADIUS_M - FADE_FROM_M).toFixed(1)}, 0.0, 1.0);
#else
 vTerraceFade = 1.0;
#endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vTerraceFade;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
 if (vTerraceFade < 0.999) { vec2 q = floor(gl_FragCoord.xy); float th = fract(52.9829189 * fract(dot(q, vec2(0.06711056, 0.00583715)))); if (th >= vTerraceFade) discard; }`);
  };
  material.customProgramCacheKey = () => merged ? 'canal-terraces-merged' : 'canal-terraces';
  return material;
}

export class TerraceLayer {
  readonly debug = { ready: false, terraces: 0, units: 0, draws: 0, instances: 0, triangles: 0, near: 0, far: 0, rebuilds: 0, buildMs: 0, byModel: {} as Record<string, number> };
  private scene: any; private transform: any; private origin: any; private scale = 1;
  private unregister: (() => void) | null = null;
  private units: DecodedUnit[] = []; private pos = new Float64Array(0); private buckets = new Map<string, number[]>();
  private meshes: any[] = []; private culls: InstanceCull[] = []; private geometries = new Map<string, any>(); private material: any = null;
  private readonly riderUniform: { value: any };
  private builtAt: [number, number] | null = null; private suspended = false; private groundBase: ((p: [number, number]) => number | undefined) | null = null;
  private readonly rebuilds: RebuildCoalescer;
  private readonly clipFromLocal: any; private readonly frustum: any;
  constructor(private readonly cameraMap: any, private readonly mercator: any, private readonly opts: { sharedFrame?: any; camera?: any; rider?: () => [number, number] | null } = {}) {
    const { THREE } = W().CanalRecallThree;
    this.scene = new THREE.Group(); this.scene.name = 'terraces';
    this.origin = mercator.MercatorCoordinate.fromLngLat([4.9, 52.37], 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.riderUniform = { value: new THREE.Vector2(0, 0) };
    this.clipFromLocal = new THREE.Matrix4(); this.frustum = new THREE.Frustum();
    this.rebuilds = new RebuildCoalescer(() => this.rebuild(), undefined, extrasRebuildSync());
    this.unregister = opts.sharedFrame?.register('terraces', {
      root: this.scene, lateRoot: () => this.scene,
      mercatorFromLocal: () => this.transform.elements,
      beforeRender: (ctx: any) => {
        const on = this.debug.ready && !this.suspended && ctx.zoom >= MIN_ZOOM;
        if (!on) { this.debug.draws = 0; this.debug.triangles = 0; return false; }
        const c = this.centreLocal();
        if (c) {
          this.riderUniform.value.set(c[0], c[1]);
          if (!this.builtAt || Math.hypot(c[0] - this.builtAt[0], c[1] - this.builtAt[1]) > REBUILD_M) this.rebuilds.request();
        }
        if (!this.meshes.length) { this.debug.draws = 0; this.debug.triangles = 0; return false; }
        this.clipFromLocal.multiplyMatrices(ctx.clipFromWorld, ctx.worldFromMercator).multiply(this.transform);
        let draws = 0, triangles = 0;
        for (const cull of this.culls) { cull.update(this.clipFromLocal, this.frustum); const n = cull.mesh.count; cull.mesh.visible = n > 0; if (n > 0) { draws++; triangles += n * cull.mesh.geometry.userData.triangles; } }
        for (const mesh of this.meshes) if (mesh.userData?.merged) { draws++; triangles += mesh.geometry.userData.triangles; }
        this.debug.draws = draws; this.debug.triangles = triangles;
        return draws > 0;
      },
    }, { order: 33 }) ?? null;
  }
  /** Local metres (mercator-metre frame of the transform) of a lng/lat. */
  private local(lng: number, lat: number): [number, number] {
    const p = this.mercator.MercatorCoordinate.fromLngLat([lng, lat], 0);
    return [(p.x - this.origin.x) / this.scale, -(p.y - this.origin.y) / this.scale];
  }
  private centreLocal(): [number, number] | null {
    const cam = this.opts.camera ?? this.cameraMap?.api;
    const view = cam?.center?.() ?? this.cameraMap?.getCenter?.();
    const c = radiusCentre(this.opts.rider?.() ?? null, view ? { lng: view.lng, lat: view.lat } : { lng: NaN, lat: NaN });
    return Number.isFinite(c[0]) && Number.isFinite(c[1]) ? this.local(c[0], c[1]) : null;
  }
  async load(extractPath: string): Promise<void> {
    if (!extractPath.endsWith('/amsterdam')) return;
    this.root = extractPath;
    try {
      const res = await fetch(new URL(`${extractPath}/${TERRACES_EXTRACT}/index.json`, location.href));
      if (!res.ok) return;
      const ex = await res.json() as TerracesExtract;
      if (ex.version !== 1 || !Array.isArray(ex.terraces)) throw new Error('Invalid terraces extract');
      // terraceFallback (terraces/fallback.ts, lane street-leftovers-20261211): the OSM outdoor-seating cafés with no permit
      // terrace get their small fallback terraces from fallback.json (same shape and model list); off: never fetched.
      if (terraceFallbackFlag()) {
        const fb = await fetch(new URL(`${extractPath}/${TERRACES_EXTRACT}/${FALLBACK_FILE}`, location.href)).then(r => (r.ok ? r.json() as Promise<TerracesExtract> : null)).catch(() => null);
        if (fb?.version === 1 && Array.isArray(fb.terraces) && fb.models.join() === ex.models.join()) ex.terraces = [...ex.terraces, ...fb.terraces];
      }
      const ids = ex.models.map(m => (TERRACE_MODEL_IDS as readonly string[]).indexOf(m));
      this.units = oneAPlace(decodeUnits(ex).filter(u => ids[u.m] >= 0).map(u => ({ ...u, m: ids[u.m] })), m => (TABLE_SET_IDS as readonly string[]).includes(TERRACE_MODEL_IDS[m]));
      this.colours = ex.colours;
      this.pos = new Float64Array(this.units.length * 2); this.buckets.clear();
      this.units.forEach((u, i) => {
        const [x, y] = this.local(u.lng, u.lat); this.pos[2 * i] = x; this.pos[2 * i + 1] = y;
        const k = `${Math.floor(x / BUCKET_M)}_${Math.floor(y / BUCKET_M)}`; (this.buckets.get(k) ?? this.buckets.set(k, []).get(k)!).push(i);
      });
      this.debug.terraces = ex.terraces.length; this.debug.units = this.units.length; this.debug.ready = true;
      this.rebuilds.request(); this.cameraMap.triggerRepaint?.();
    } catch (error) { console.warn('Terraces unavailable.', error); }
  }
  private colours: string[] = []; private root = ''; private plants: PlantParts | null = null; private plantsAsked = false;
  setGroundBase(fn: ((p: [number, number]) => number | undefined) | null): void { this.groundBase = fn; this.refreshGroundBases(); }
  private readonly heights = new GroundHeights();
  refreshGroundBases(): void { this.heights.reset(); if (this.debug.ready) { this.builtAt = null; this.rebuilds.request(); } }
  /**
   * Only waking from a suspension rebuilds: the world view calls this every frame (cityExtras.setSuspended from the
   * game's sync), and a request on each call rebuilt the terraces ~8 times a second at a standing pose, each rebuild
   * asking for a repaint, so the world never went idle (render-on-change.spec: 17 draws in 2 still seconds, 2026-12-11).
   */
  setSuspended(v: boolean): void { const was = this.suspended; this.suspended = !!v; if (was && !v) this.rebuilds.request(); }
  remove(): void { this.unregister?.(); this.unregister = null; this.rebuilds.cancel(); this.clear(); for (const g of this.geometries.values()) g.dispose(); this.geometries.clear(); this.material?.dispose(); this.material = null; }
  private clear(): void { for (const m of this.meshes) { this.scene.remove(m); if (m.userData?.merged) m.geometry.dispose(); else m.dispose?.(); } this.meshes = []; this.culls = []; }
  /** Every unit to draw with its level: parasols, planters and screens by the near and far lists, table sets by setLevels. */
  private levels(near: number[], far: number[], at: [number, number]): { i: number; level: SetLevel }[] {
    const all = [...near.map(i => ({ i, level: 'near' as SetLevel })), ...far.map(i => ({ i, level: 'far' as SetLevel }))];
    const sets = all.filter(e => (TABLE_SET_IDS as readonly string[]).includes(TERRACE_MODEL_IDS[this.units[e.i].m]));
    setLevels(sets.map(e => Math.hypot(this.pos[2 * e.i] - at[0], this.pos[2 * e.i + 1] - at[1]))).forEach((level, k) => { sets[k].level = level; });
    return all;
  }
  private geometry(id: TerraceModelId, level: SetLevel, look: number): any {
    const key = `${id}-${look}-${level}`;
    let g = this.geometries.get(key);
    if (!g) {
      const { THREE } = W().CanalRecallThree, m = terraceModel(id, level, look);
      g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.positions, 3)); g.setAttribute('color', new THREE.BufferAttribute(m.colours, 3));
      g.computeVertexNormals(); g.computeBoundingSphere(); g.userData.triangles = m.triangles;
      this.geometries.set(key, g);
    }
    return g;
  }
  /** The merged path (terraceMergeOn): every selected unit in one mesh, one draw. */
  private rebuildMerged(THREE: any, near: number[], far: number[], at: [number, number], t0: number): void {
    const col = new THREE.Color(), byModel: Record<string, number> = {}, list: MergeUnit[] = [];
    for (const { i, level: band } of this.levels(near, far, at)) {
      const u = this.units[i], { id, look, level, colour, key } = unitDrawing(u, band, this.colours);
      byModel[key] = (byModel[key] ?? 0) + 1;
      const z = this.groundBase ? (this.heights.at(u, this.groundBase) ?? 0) + (u.deckM ?? unitLiftM(u.level)) : 0;
      const slot = colour ? col.set(colour) : col.setRGB(1, 1, 1);
      list.push({ model: terraceModel(id, level, look), x: this.pos[2 * i], y: this.pos[2 * i + 1], z, yaw: u.yaw, slot: [slot.r, slot.g, slot.b] });
    }
    if (list.length) {
      const m = mergeTerraceUnits(list), geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(m.colours, 3));
      geometry.setAttribute('terraceAnchor', new THREE.BufferAttribute(m.anchors, 2));
      geometry.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
      ensureGeometryBounds(THREE, geometry); geometry.userData.triangles = m.triangles;
      const mesh = new THREE.Mesh(geometry, this.material);
      mesh.name = 'terraces/merged'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = !!this.opts.sharedFrame;
      mesh.userData.merged = true;
      this.scene.add(mesh); this.meshes.push(mesh);
    }
    Object.assign(this.debug, { instances: near.length + far.length, near: near.length, far: far.length, byModel, rebuilds: this.debug.rebuilds + 1, buildMs: +(performance.now() - t0).toFixed(2) });
    this.cameraMap.triggerRepaint?.();
  }
  /** Real leaves in every near planter (freePlants/pack.ts), over the kit's low green block, and a small geranium on the tables beside the rider that have a flower pot. */
  private plantLeaves(THREE: any, near: number[], levels: readonly { i: number; level: SetLevel }[]): void {
    const some = near.filter(i => TERRACE_MODEL_IDS[this.units[i].m] === 'planter'), pots = levels.flatMap(({ i, level }) => {
      const u = this.units[i], id = TERRACE_MODEL_IDS[u.m], spot = level === 'close' ? flowerSpot(id as TableSetId, setLook(id as TableSetId, u.seed).look) : null; return spot ? [{ i, spot }] : [];
    });
    if (!some.length && !pots.length) return;
    this.plants ??= new PlantParts(THREE, this.root);
    if (!this.plants.here) { if (!this.plantsAsked) { this.plantsAsked = true; void this.plants.ready().then(ok => { if (ok) { this.builtAt = null; this.rebuilds.request(); this.cameraMap.triggerRepaint?.(); } }); } return; }
    // The furniture's own polygonOffset pulls the green block towards the eye, through leaves 4 cm before it; they take the same.
    const leaves = Object.assign(this.plants.leaves(), { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 });
    const m = new THREE.Matrix4(), tint = new THREE.Color();
    const draw = (shape: string, name: string, units: readonly { i: number; spot: readonly [number, number, number] }[], [w, d, h]: readonly [number, number, number], colour?: (i: number) => string, loose = false) => {
      if (!units.length) return;
      const mesh = new THREE.InstancedMesh(this.plants!.shape(shape), leaves, units.length);
      units.forEach(({ i, spot: [px, py, pz] }, j) => {
        const u = this.units[i], c = Math.cos(u.yaw), s = Math.sin(u.yaw), base = this.groundBase ? (this.heights.at(u, this.groundBase) ?? 0) + (u.deckM ?? unitLiftM(u.level)) : 0;
        const f = loose && i % 2 ? -1 : 1, high = loose ? h * (0.85 + 0.3 * ((i * 0.618) % 1)) : h;
        mesh.setMatrixAt(j, m.set(f * c * w, -f * s * d, 0, this.pos[2 * i] + px * c - py * s, f * s * w, f * c * d, 0, this.pos[2 * i + 1] + px * s + py * c, 0, 0, high, base + pz, 0, 0, 0, 1));
        mesh.setColorAt(j, colour ? tint.set(colour(i)) : tint.setRGB(1, 1, 1));
      });
      mesh.name = name; mesh.castShadow = false; mesh.receiveShadow = !!this.opts.sharedFrame; mesh.computeBoundingSphere();
      this.scene.add(mesh); this.meshes.push(mesh);
    };
    const rims = (fill: number) => some.filter(i => planterFill(this.units[i].seed) === fill).map(i => ({ i, spot: [0, 0, HEDGE_FOOT_M] as const }));
    draw('cafe-hedge/near', 'terraces/hedges', rims(HEDGE_FILL), HEDGE);
    // Every second trough turned round and none quite as high as the next, or a row of them repeats.
    draw('cafe-grass/near', 'terraces/grasses', rims(GRASS_FILL), [1, 1, 1], undefined, true); draw('cafe-olive/near', 'terraces/olives', rims(OLIVE_FILL), [1, 1, 1], undefined, true);
    draw('table-flower/near', 'terraces/table-flowers', pots, TABLE_FLOWER, i => TABLE_BLOOMS[Math.floor(this.units[i].seed / 11) % TABLE_BLOOMS.length]);
  }
  private rebuild(): void {
    if (!this.debug.ready || this.suspended) return;
    const t0 = performance.now();
    this.clear();
    const c = this.centreLocal();
    if (!c || (this.cameraMap.getZoom?.() ?? 20) < MIN_ZOOM) { this.builtAt = null; return; }
    this.builtAt = c;
    const { THREE } = W().CanalRecallThree;
    const merge = terraceMergeOn();
    this.material ??= terraceMaterial(THREE, this.riderUniform, merge);
    const picked = selectUnits(this.pos, this.buckets, c[0], c[1]);
    const known = (ids: number[]) => !this.groundBase ? ids : ids.filter(i => this.heights.at(this.units[i], this.groundBase) !== undefined);
    const near = known(picked.near), far = known(picked.far);
    if (freePlantsOn('beds')) this.plantLeaves(THREE, near, this.levels(near, far, c));
    if (merge) { this.rebuildMerged(THREE, near, far, c, t0); return; }
    const groups = new Map<string, { id: TerraceModelId; level: SetLevel; look: number; items: { i: number; colour: string | undefined }[] }>();
    for (const { i, level: band } of this.levels(near, far, c)) {
      const { id, level, look, colour, key } = unitDrawing(this.units[i], band, this.colours);
      (groups.get(key) ?? groups.set(key, { id, level, look, items: [] }).get(key)!).items.push({ i, colour });
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), white = new THREE.Color(1, 1, 1), col = new THREE.Color();
    const byModel: Record<string, number> = {};
    for (const [key, g] of groups) {
      const geometry = this.geometry(g.id, g.level, g.look), mesh = new THREE.InstancedMesh(geometry, this.material, g.items.length);
      mesh.name = `terraces/${key}`;
      g.items.forEach(({ i, colour }, j) => {
        const u = this.units[i], base = this.groundBase ? (this.heights.at(u, this.groundBase) ?? 0) + (u.deckM ?? unitLiftM(u.level)) : 0;
        pos.set(this.pos[2 * i], this.pos[2 * i + 1], base); q.setFromAxisAngle(z, u.yaw);
        m4.compose(pos, q, one); mesh.setMatrixAt(j, m4);
        mesh.setColorAt(j, colour ? col.set(colour) : white);
      });
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = !!this.opts.sharedFrame;
      this.scene.add(mesh); this.meshes.push(mesh);
      if (this.opts.sharedFrame) this.culls.push(new InstanceCull(THREE, mesh, { castShadow: false }));
      byModel[key] = g.items.length;
    }
    Object.assign(this.debug, { instances: near.length + far.length, near: near.length, far: far.length, byModel, rebuilds: this.debug.rebuilds + 1, buildMs: +(performance.now() - t0).toFixed(2) });
    this.cameraMap.triggerRepaint?.();
  }
}
