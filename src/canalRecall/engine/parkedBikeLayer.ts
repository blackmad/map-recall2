// The bikes in the city's racks (streetIcons/parkedBikes.ts has the rows and the shapes). Instanced: a round model for
// the bikes beside the rider, the same bike in flat strips beyond, and the hoops they stand at. The lists are rebuilt
// when the rider has moved MOVE_M, only from rows whose ground is known. A touch screen draws a shorter ring.
// `?parkedBikes=0` never builds the layer.
import { RIDE_BASE_LIFT_M } from '../streetFurniture/models';
import { BIKE_PAINT, PARKED_BIKES_EXTRACT, bikeModel, bikesIn, rackDeck, rackHoop, type ParkedBike, type ParkedBikesExtract } from '../streetIcons/parkedBikes';
import type { IconArrays } from '../streetIcons/soup';

const W = () => globalThis as any;
export const MOVE_M = 6, /** How often rows still waiting for their ground are asked again, ms. */ RETRY_MS = 500, MIN_ZOOM = 15, CELL_M = 100;
/** Metres round the rider: round bikes (at most `round`, a station's racks hold hundreds), flat bikes, hoops; and the most bikes drawn, the far ring shrinking at a station's racks. */
export const RINGS = { desk: { near: 14, round: 150, far: 170, hoops: 70, most: 900 }, touch: { near: 9, round: 60, far: 100, hoops: 40, most: 350 } } as const;
type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> }; matchMedia?: (q: string) => { matches: boolean } };
export function parkedBikesOn(): boolean {
  const g = globalThis as G;
  return new URLSearchParams(g.location?.search ?? '').get('parkedBikes') !== '0' && g.process?.env?.PARKED_BIKES !== '0';
}
const touch = (): boolean => { try { return !!(globalThis as G).matchMedia?.('(pointer: coarse)')?.matches; } catch { return false; } };

type GroundBase = (p: [number, number]) => number | null | undefined;
interface Row { x: number; y: number; /** Unit vector along the row. */ ux: number; uy: number; half: number; places: number; pitch: number; deck: boolean; ends: [[number, number], [number, number]]; z: [number, number] | null; zEpoch: number; seed: number; bikes: ParkedBike[] | null }
type Kind = 'near' | 'nearCrate' | 'far' | 'farCrate' | 'hoop' | 'deck';

export class ParkedBikeLayer {
  readonly debug = { ready: false, rows: 0, near: 0, far: 0, hoops: 0, triangles: 0, rebuilds: 0, lastMs: 0 };
  private readonly scene: any; private readonly transform: any; private readonly origin: any; private readonly scale: number;
  private unregister: (() => void) | null;
  private readonly cells = new Map<string, Row[]>(); private meshes: Record<Kind, any> | null = null; private material: any = null;
  private at: [number, number] | null = null; private waiting = false; private triedAt = 0; private suspended = false; private groundBase: GroundBase | null = null;
  private baseEpoch = 1;
  private readonly ring = touch() ? RINGS.touch : RINGS.desk;
  private scratchM: any = null; private scratchLean: any = null; private scratchColor: any = null;

  constructor(private readonly cameraMap: any, private readonly mercator: any, private readonly opts: { sharedFrame?: any; rider?: () => [number, number] | null } = {}) {
    const { THREE } = W().CanalRecallThree;
    this.scene = new THREE.Group(); this.scene.name = 'parked-bikes';
    this.origin = mercator.MercatorCoordinate.fromLngLat([4.9, 52.37], 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.unregister = opts.sharedFrame?.register('parked-bikes', {
      root: this.scene, lateRoot: () => this.scene, mercatorFromLocal: () => this.transform.elements,
      beforeRender: (ctx: any) => !this.suspended && ctx.zoom >= MIN_ZOOM && this.update(),
    }, { order: 36 }) ?? null;
  }
  async load(extractPath: string): Promise<void> {
    if (!extractPath.endsWith('/amsterdam')) return;
    try {
      const res = await fetch(new URL(`${extractPath}/${PARKED_BIKES_EXTRACT}`, location.href));
      if (!res.ok) return;
      this.take(await res.json() as ParkedBikesExtract);
    } catch (error) { console.warn('Parked bikes unavailable.', error); }
  }
  take(ex: ParkedBikesExtract): void {
    if (ex.version !== 1 || !Array.isArray(ex.rows)) throw new Error('Invalid parked bikes extract');
    ex.rows.forEach(([lng, lat, bearing, places, pitch, deck], seed) => {
      const [x, y] = this.local(lng, lat), a = bearing * Math.PI / 180, ux = Math.sin(a), uy = Math.cos(a), half = (places - 1) * pitch / 2;
      const kx = 111320 * Math.cos(lat * Math.PI / 180), end = (k: number): [number, number] => [lng + ux * half * k / kx, lat + uy * half * k / 111250];
      const row: Row = { x, y, ux, uy, half, places, pitch, deck: !!deck, ends: [end(-1), end(1)], z: null, zEpoch: 0, seed, bikes: null }, key = `${Math.floor(x / CELL_M)},${Math.floor(y / CELL_M)}`;
      const cell = this.cells.get(key); if (cell) cell.push(row); else this.cells.set(key, [row]);
    });
    if (!this.meshes && W().CanalRecallThree?.THREE) {
      this.meshes = this.build();
      this.opts.sharedFrame?.compileAsync?.(this.scene);
    }
    Object.assign(this.debug, { ready: true, rows: ex.rows.length });
    this.at = null; this.cameraMap.triggerRepaint?.();
  }
  setGroundBase(fn: GroundBase | null): void { this.groundBase = fn; this.refreshGroundBases(); }
  /** The ground changed or arrived: bump epoch in O(1) so nearby rows read fresh heights on the next rebuild without walking all 15,000 city rows. */
  refreshGroundBases(): void { this.baseEpoch++; this.at = null; }
  setSuspended(v: boolean): void { this.suspended = !!v; }
  remove(): void {
    this.unregister?.(); this.unregister = null;
    if (this.meshes) for (const m of Object.values(this.meshes)) { this.scene.remove(m); m.geometry.dispose(); m.dispose(); }
    this.material?.dispose(); this.meshes = this.material = null; this.cells.clear();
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
    return this.debug.near + this.debug.far + this.debug.hoops > 0;
  }
  private heights(r: Row): [number, number] | null {
    if (r.z && r.zEpoch === this.baseEpoch) return r.z;
    if (!this.groundBase) return [RIDE_BASE_LIFT_M, RIDE_BASE_LIFT_M];
    const a = this.groundBase(r.ends[0]), b = this.groundBase(r.ends[1]);
    if (!Number.isFinite(a ?? NaN) || !Number.isFinite(b ?? NaN)) return null;
    // A deck is level, at the lower end's quay.
    const low = Math.min(a!, b!);
    r.zEpoch = this.baseEpoch;
    return r.z = [(r.deck ? low : a!) + RIDE_BASE_LIFT_M, (r.deck ? low : b!) + RIDE_BASE_LIFT_M];
  }
  private rebuild(x: number, y: number): void {
    const t0 = performance.now(), { near, round, far, hoops, most } = this.ring, found: number[][] = [], lists: Record<Kind, number[]> = { near: [], nearCrate: [], far: [], farCrate: [], hoop: [], deck: [] }, n = Math.ceil((far + 20) / CELL_M);
    this.at = [x, y]; this.waiting = false; this.triedAt = t0;
    const cx = Math.floor(x / CELL_M), cy = Math.floor(y / CELL_M);
    for (let i = cx - n; i <= cx + n; i++) for (let j = cy - n; j <= cy + n; j++) for (const r of this.cells.get(`${i},${j}`) ?? []) {
      if (Math.hypot(r.x - x, r.y - y) > far + r.half) continue;
      const z = this.heights(r); if (!z) { this.waiting = true; continue; }
      const zAt = (s: number) => z[0] + (z[1] - z[0]) * (r.half ? (s + r.half) / (2 * r.half) : 0.5), across = Math.atan2(r.ux, -r.uy);
      for (const b of r.bikes ??= bikesIn(r.places, r.pitch, r.seed)) {
        const px = r.x + r.ux * b.s - r.uy * b.t, py = r.y + r.uy * b.s + r.ux * b.t, d = Math.hypot(px - x, py - y);
        if (d > far) continue;
        found.push([d, b.crate ? 1 : 0, px, py, zAt(b.s), across + b.skew + (b.back ? Math.PI : 0), b.lean, b.paint]);
      }
      // Planks a metre long, end to end.
      if (r.deck) for (let s = -Math.ceil(r.half); s <= Math.ceil(r.half); s++) lists.deck.push(r.x + r.ux * s, r.y + r.uy * s, z[0], across, 0, 0);
      for (let k = 0.5; k < r.places; k += 2) {
        const s = (k - (r.places - 1) / 2) * r.pitch, px = r.x + r.ux * s, py = r.y + r.uy * s;
        if (Math.hypot(px - x, py - y) <= hoops) lists.hoop.push(px, py, zAt(s), across, 0, 0);
      }
    }
    found.sort((a, b) => a[0] - b[0]);
    if (found.length > most) found.length = most;
    for (let i = 0; i < found.length; i++) {
      const f = found[i], d = f[0], crate = f[1];
      const dst = lists[d <= near && i < round ? (crate ? 'nearCrate' : 'near') : crate ? 'farCrate' : 'far'];
      dst.push(f[2], f[3], f[4], f[5], f[6], f[7]);
    }
    this.fill(lists);
    this.debug.rebuilds++; this.debug.lastMs = performance.now() - t0;
  }
  private fill(lists: Record<Kind, number[]>): void {
    const { THREE } = W().CanalRecallThree;
    this.meshes ??= this.build();
    const m = this.scratchM ??= new THREE.Matrix4(), lean = this.scratchLean ??= new THREE.Matrix4(), c = this.scratchColor ??= new THREE.Color();
    let triangles = 0;
    for (const kind of Object.keys(lists) as Kind[]) {
      const l = lists[kind], count = l.length / 6;
      let mesh = this.meshes[kind];
      if (mesh.instanceMatrix.count < count) {
        const bigger = this.instanced(kind, mesh.geometry, Math.ceil(count * 1.5));
        this.scene.remove(mesh); mesh.dispose(); mesh = this.meshes[kind] = bigger;
      }
      for (let i = 0; i < count; i++) {
        const base = i * 6;
        const x = l[base], y = l[base + 1], z = l[base + 2], yaw = l[base + 3], tilt = l[base + 4], paint = l[base + 5];
        m.makeRotationZ(yaw); if (tilt) m.multiply(lean.makeRotationX(tilt)); m.setPosition(x, y, z);
        mesh.setMatrixAt(i, m);
        if (kind !== 'hoop' && kind !== 'deck') mesh.setColorAt(i, c.set(BIKE_PAINT[paint]));
      }
      mesh.count = count; mesh.visible = count > 0; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      triangles += count * mesh.geometry.getAttribute('position').count / 3;
    }
    const size = (k: Kind) => lists[k].length / 6;
    Object.assign(this.debug, { near: size('near') + size('nearCrate'), far: size('far') + size('farCrate'), hoops: size('hoop'), triangles });
  }
  private build(): Record<Kind, any> {
    const { THREE } = W().CanalRecallThree;
    this.material = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, metalness: 0, vertexColors: true });
    const make = (kind: Kind, a: IconArrays) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(a.positions, 3)); g.setAttribute('color', new THREE.BufferAttribute(a.colours, 3)); g.computeVertexNormals();
      return this.instanced(kind, g, 64);
    };
    return { near: make('near', bikeModel(true, false)), nearCrate: make('nearCrate', bikeModel(true, true)), far: make('far', bikeModel(false, false)), farCrate: make('farCrate', bikeModel(false, true)), hoop: make('hoop', rackHoop()), deck: make('deck', rackDeck()) };
  }
  private instanced(kind: Kind, geometry: any, capacity: number): any {
    const { THREE } = W().CanalRecallThree, m = new THREE.InstancedMesh(geometry, this.material, capacity);
    m.name = `parked-bikes/${kind}`; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = !!this.opts.sharedFrame; m.count = 0;
    this.scene.add(m);
    return m;
  }
}
