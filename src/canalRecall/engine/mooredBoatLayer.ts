// The small boats tied up along the canals (mooredBoats/). Instanced: a boat with its fittings near the rider, the same
// hull with its lid or well beyond. The lists are rebuilt when the rider has moved MOVE_M, only from boats whose water is
// known. A touch screen draws shorter rings. `?mooredBoats=0` never builds the layer.
import { linearOf } from '../markets/stallKit';
import { BOAT_KINDS, MOORED_BOATS_EXTRACT, decodeBoats, type BoatKind, type MooredBoat, type MooredBoatsExtract } from '../mooredBoats/extract';
import { NOMINAL, boatModel, type BoatArrays } from '../mooredBoats/shapes';

const W = () => globalThis as any;
export const MOVE_M = 8, /** How often boats still waiting for their water are asked again, ms. */ RETRY_MS = 500, MIN_ZOOM = 14, CELL_M = 200;
/** Metres round the rider. */
export const RINGS = { desk: { near: 55, far: 420 }, touch: { near: 30, far: 220 } } as const;
type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> }; matchMedia?: (q: string) => { matches: boolean } };
export function mooredBoatsOn(): boolean {
  const g = globalThis as G;
  return new URLSearchParams(g.location?.search ?? '').get('mooredBoats') !== '0' && g.process?.env?.MOORED_BOATS !== '0';
}
const touch = (): boolean => { try { return !!(globalThis as G).matchMedia?.('(pointer: coarse)')?.matches; } catch { return false; } };

type WaterBase = (p: [number, number]) => number | null | undefined;
type Afloat = MooredBoat & { x: number; y: number; z: number | null };
type Key = `${BoatKind}/${'near' | 'far'}`;

export class MooredBoatLayer {
  readonly debug = { ready: false, boats: 0, near: 0, far: 0, triangles: 0, rebuilds: 0, lastMs: 0 };
  private readonly scene: any; private readonly transform: any; private readonly origin: any; private readonly scale: number;
  private unregister: (() => void) | null;
  private readonly cells = new Map<string, Afloat[]>(); private readonly meshes = new Map<Key, any>(); private material: any = null;
  private hulls: number[][] = []; private fits: number[][] = [];
  private at: [number, number] | null = null; private waiting = false; private triedAt = 0; private suspended = false; private waterBase: WaterBase | null = null;
  private readonly ring = touch() ? RINGS.touch : RINGS.desk;

  constructor(private readonly cameraMap: any, private readonly mercator: any, private readonly opts: { sharedFrame?: any; rider?: () => [number, number] | null } = {}) {
    const { THREE } = W().CanalRecallThree;
    this.scene = new THREE.Group(); this.scene.name = 'moored-boats';
    this.origin = mercator.MercatorCoordinate.fromLngLat([4.9, 52.37], 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.unregister = opts.sharedFrame?.register('moored-boats', {
      root: this.scene, mercatorFromLocal: () => this.transform.elements,
      beforeRender: (ctx: any) => !this.suspended && ctx.zoom >= MIN_ZOOM && this.update(),
    }, { order: 36 }) ?? null;
  }
  async load(extractPath: string): Promise<void> {
    if (!extractPath.endsWith('/amsterdam')) return;
    try {
      const res = await fetch(new URL(`${extractPath}/${MOORED_BOATS_EXTRACT}`, location.href));
      if (!res.ok) return;
      this.take(await res.json() as MooredBoatsExtract);
    } catch (error) { console.warn('Moored boats unavailable.', error); }
  }
  take(ex: MooredBoatsExtract): void {
    const boats = decodeBoats(ex);
    this.hulls = ex.hulls.map(linearOf); this.fits = ex.fits.map(linearOf);
    for (const b of boats) {
      const [x, y] = this.local(b.lng, b.lat), key = `${Math.floor(x / CELL_M)},${Math.floor(y / CELL_M)}`, boat = { ...b, x, y, z: null }, cell = this.cells.get(key);
      if (cell) cell.push(boat); else this.cells.set(key, [boat]);
    }
    Object.assign(this.debug, { ready: true, boats: boats.length });
    this.at = null; this.cameraMap.triggerRepaint?.();
  }
  setWaterBase(fn: WaterBase | null): void { this.waterBase = fn; this.refreshGroundBases(); }
  /** New ground or water arrived: read every level again at the next rebuild, which is the next frame. */
  refreshGroundBases(): void { for (const boats of this.cells.values()) for (const b of boats) b.z = null; this.at = null; }
  setSuspended(v: boolean): void { this.suspended = !!v; }
  remove(): void {
    this.unregister?.(); this.unregister = null;
    for (const m of this.meshes.values()) { this.scene.remove(m); m.geometry.dispose(); m.dispose(); }
    this.meshes.clear(); this.material?.dispose(); this.material = null; this.cells.clear();
  }

  private local(lng: number, lat: number): [number, number] {
    const p = this.mercator.MercatorCoordinate.fromLngLat([lng, lat], 0);
    return [(p.x - this.origin.x) / this.scale, -(p.y - this.origin.y) / this.scale];
  }
  /** Whether anything shows; the lists follow the rider in steps of MOVE_M. */
  update(): boolean {
    const v = this.opts.rider?.() ?? (() => { const c = this.cameraMap.getCenter?.(); return c ? [c.lng, c.lat] as [number, number] : null; })();
    if (!v || !this.cells.size) return false;
    const [x, y] = this.local(...v);
    if (!this.at || Math.hypot(x - this.at[0], y - this.at[1]) >= MOVE_M || (this.waiting && performance.now() - this.triedAt > RETRY_MS)) this.rebuild(x, y);
    return this.debug.near + this.debug.far > 0;
  }
  private rebuild(x: number, y: number): void {
    const t0 = performance.now(), { near, far } = this.ring, lists = new Map<Key, Afloat[]>(), n = Math.ceil(far / CELL_M);
    this.at = [x, y]; this.waiting = false; this.triedAt = t0;
    const cx = Math.floor(x / CELL_M), cy = Math.floor(y / CELL_M);
    for (let i = cx - n; i <= cx + n; i++) for (let j = cy - n; j <= cy + n; j++) for (const b of this.cells.get(`${i},${j}`) ?? []) {
      const d = Math.hypot(b.x - x, b.y - y);
      if (d > far) continue;
      if (b.z === null) {
        const z = this.waterBase ? this.waterBase([b.lng, b.lat]) : null;
        if (!Number.isFinite(z ?? NaN)) { this.waiting = true; continue; }
        b.z = z!;
      }
      const key: Key = `${b.kind}/${d <= near ? 'near' : 'far'}`, list = lists.get(key);
      if (list) list.push(b); else lists.set(key, [b]);
    }
    this.fill(lists);
    this.debug.rebuilds++; this.debug.lastMs = performance.now() - t0;
  }
  private fill(lists: Map<Key, Afloat[]>): void {
    const { THREE } = W().CanalRecallThree, m = new THREE.Matrix4(), s = new THREE.Vector3();
    Object.assign(this.debug, { near: 0, far: 0, triangles: 0 });
    for (const kind of BOAT_KINDS) for (const tier of ['near', 'far'] as const) {
      const key: Key = `${kind}/${tier}`, list = lists.get(key) ?? [];
      let mesh = this.meshes.get(key);
      if (!mesh && !list.length) continue;
      if (!mesh || mesh.instanceMatrix.count < list.length) {
        const geometry = mesh?.geometry ?? this.geometry(boatModel(kind, tier === 'near'));
        if (mesh) { this.scene.remove(mesh); mesh.dispose(); }
        mesh = this.instanced(key, geometry, Math.max(16, Math.ceil(list.length * 1.5))); this.meshes.set(key, mesh);
      }
      const hull = mesh.geometry.getAttribute('hullTint'), fit = mesh.geometry.getAttribute('fitTint'), nominal = NOMINAL[kind];
      list.forEach((b, i) => {
        const across = b.width / nominal.width;
        m.makeRotationZ(b.yaw); m.scale(s.set(b.length / nominal.length, across, Math.min(1.35, Math.max(0.8, Math.sqrt(across))))); m.setPosition(b.x, b.y, b.z);
        mesh.setMatrixAt(i, m); hull.setXYZ(i, ...this.hulls[b.hull]); fit.setXYZ(i, ...this.fits[b.fit]);
      });
      mesh.count = list.length; mesh.visible = list.length > 0; mesh.instanceMatrix.needsUpdate = true; hull.needsUpdate = fit.needsUpdate = true;
      this.debug[tier] += list.length; this.debug.triangles += list.length * mesh.geometry.getAttribute('position').count / 3;
    }
  }
  private geometry(a: BoatArrays): any {
    const { THREE } = W().CanalRecallThree, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(a.positions, 3)); g.setAttribute('color', new THREE.BufferAttribute(a.colours, 3)); g.setAttribute('boatPart', new THREE.BufferAttribute(a.parts, 1));
    g.computeVertexNormals(); return g;
  }
  private instanced(key: Key, geometry: any, capacity: number): any {
    const { THREE } = W().CanalRecallThree;
    this.material ??= this.paint();
    for (const name of ['hullTint', 'fitTint']) geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3));
    const m = new THREE.InstancedMesh(geometry, this.material, capacity);
    m.name = `moored-boats/${key}`; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = !!this.opts.sharedFrame; m.count = 0;
    this.scene.add(m);
    return m;
  }
  /** One material for every boat: the hull and the cover take the boat's own colours, so a kind is one draw. */
  private paint(): any {
    const { THREE } = W().CanalRecallThree, m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, metalness: 0, vertexColors: true });
    m.onBeforeCompile = (shader: any) => {
      shader.vertexShader = `attribute float boatPart;\nattribute vec3 hullTint;\nattribute vec3 fitTint;\n${shader.vertexShader}`
        .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= boatPart < 0.5 ? vec3(1.0) : boatPart < 1.5 ? hullTint : fitTint;');
    };
    m.customProgramCacheKey = () => 'moored-boats';
    return m;
  }
}
