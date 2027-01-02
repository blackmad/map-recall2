// The small boats tied up along the canals (mooredBoats/): a boat with its fittings near the rider, the same hull with its
// lid or well beyond. All of them are written into one mesh, so they cost one draw and no shader of their own however many
// kinds are in sight (instanced they took up to eight). It is written again when the rider has moved MOVE_M, only from boats
// whose water is known, into the same arrays. A touch screen draws shorter rings. `?mooredBoats=0` never builds the layer.
import { linearOf } from '../markets/stallKit';
import { MOORED_BOATS_EXTRACT, decodeBoats, type BoatKind, type MooredBoat, type MooredBoatsExtract } from '../mooredBoats/extract';
import { NOMINAL, boatModel, type BoatArrays } from '../mooredBoats/shapes';

const W = () => globalThis as any;
const PLAIN = [1, 1, 1];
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
/** A kind's shape ready to be written: its normals beside its arrays. */
type Shape = BoatArrays & { normals: Float32Array };

export class MooredBoatLayer {
  readonly debug = { ready: false, boats: 0, near: 0, far: 0, triangles: 0, rebuilds: 0, lastMs: 0 };
  private readonly scene: any; private readonly transform: any; private readonly origin: any; private readonly scale: number;
  private unregister: (() => void) | null;
  private readonly cells = new Map<string, Afloat[]>(); private readonly shapes = new Map<string, Shape>(); private mesh: any = null; private room = 0;
  private hulls: number[][] = []; private fits: number[][] = [];
  private at: [number, number] | null = null; private waiting = false; private triedAt = 0; private suspended = false; private waterBase: WaterBase | null = null;
  private readonly ring = touch() ? RINGS.touch : RINGS.desk;

  constructor(private readonly cameraMap: any, private readonly mercator: any, private readonly opts: { sharedFrame?: any; rider?: () => [number, number] | null } = {}) {
    const { THREE } = W().CanalRecallThree;
    this.scene = new THREE.Group(); this.scene.name = 'moored-boats';
    this.origin = mercator.MercatorCoordinate.fromLngLat([4.9, 52.37], 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.unregister = opts.sharedFrame?.register('moored-boats', {
      root: this.scene, lateRoot: () => this.scene, mercatorFromLocal: () => this.transform.elements,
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
    if (this.mesh) { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.mesh = null; }
    this.room = 0; this.cells.clear();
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
    const t0 = performance.now(), { near, far } = this.ring, shown: Afloat[] = [], isNear: boolean[] = [], n = Math.ceil(far / CELL_M);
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
      shown.push(b); isNear.push(d <= near);
    }
    this.fill(shown, isNear);
    this.debug.rebuilds++; this.debug.lastMs = performance.now() - t0;
  }
  private shape(kind: BoatKind, near: boolean): Shape {
    const key = `${kind}/${near}`; let s = this.shapes.get(key);
    if (!s) {
      const { THREE } = W().CanalRecallThree, a = boatModel(kind, near), g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(a.positions, 3)); g.computeVertexNormals();
      this.shapes.set(key, s = { ...a, normals: g.getAttribute('normal').array });
    }
    return s;
  }
  /** Writes every boat into the one mesh, turned, stretched to its measured size and in its own colours. */
  private fill(boats: readonly Afloat[], isNear: readonly boolean[]): void {
    const shapes = boats.map((b, i) => this.shape(b.kind, isNear[i])), total = shapes.reduce((n, s) => n + s.parts.length, 0), near = isNear.filter(Boolean).length;
    Object.assign(this.debug, { near, far: boats.length - near, triangles: total / 3 });
    if (total > this.room) this.grow(Math.ceil(total * 1.5 / 3) * 3);
    if (!this.mesh) return;
    this.mesh.visible = total > 0;
    if (!total) return;
    const g = this.mesh.geometry, [pos, nor, col] = ['position', 'normal', 'color'].map(k => g.getAttribute(k).array as Float32Array);
    let o = 0;
    boats.forEach((b, i) => {
      const s = shapes[i], nominal = NOMINAL[b.kind], sx = b.length / nominal.length, sy = b.width / nominal.width, sz = Math.min(1.35, Math.max(0.8, Math.sqrt(sy)));
      const c = Math.cos(b.yaw), d = Math.sin(b.yaw), hull = this.hulls[b.hull], fit = this.fits[b.fit], { positions: p, normals: q, colours: k } = s;
      for (let j = 0; j < p.length; j += 3, o += 3) {
        const x = p[j] * sx, y = p[j + 1] * sy, u = q[j] / sx, v = q[j + 1] / sy, w = q[j + 2] / sz, l = Math.hypot(u, v, w) || 1, tint = s.parts[j / 3] === 1 ? hull : s.parts[j / 3] === 2 ? fit : PLAIN;
        pos[o] = b.x + c * x - d * y; pos[o + 1] = b.y + d * x + c * y; pos[o + 2] = b.z! + p[j + 2] * sz;
        nor[o] = (c * u - d * v) / l; nor[o + 1] = (d * u + c * v) / l; nor[o + 2] = w / l;
        col[o] = k[j] * tint[0]; col[o + 1] = k[j + 1] * tint[1]; col[o + 2] = k[j + 2] * tint[2];
      }
    });
    g.setDrawRange(0, total);
    for (const name of ['position', 'normal', 'color']) { const a = g.getAttribute(name); a.clearUpdateRanges(); a.addUpdateRange(0, total * 3); a.needsUpdate = true; }
  }
  private grow(vertices: number): void {
    const { THREE } = W().CanalRecallThree, g = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'color']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(vertices * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.room = vertices;
    if (this.mesh) { this.mesh.geometry.dispose(); this.mesh.geometry = g; return; }
    const m = this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, metalness: 0, vertexColors: true }));
    m.name = 'moored-boats'; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = !!this.opts.sharedFrame;
    this.scene.add(m);
  }
}
