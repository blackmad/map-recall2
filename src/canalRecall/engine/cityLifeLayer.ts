// The free models borrowed from others (cityLife/models.ts): clutter on houseboat decks, quays and terraces, and birds on
// the water and the squares, both on computers only unless the address says so (cityLife/extract.ts), and scanned statues at
// their real places, always. One InstancedMesh a part of a model, the lists rebuilt when the rider has moved MOVE_M; a model's
// file is asked for when the first of its kind comes near. Birds move on the frame's own clock, as the flags do: a still
// frame costs nothing and nothing asks for repaints.
import { RIDE_BASE_LIFT_M } from '../streetFurniture/models';
import { tuftModel } from '../frontGreens/tuft';
import { BORROWED, BORROWED_DIR, LIFE_KINDS, STATUES, type BorrowedModel, type LifeKind } from '../cityLife/models';
import { CITY_LIFE_DEFAULT, CITY_LIFE_EXTRACT, decodeLife, lifeParts, type CityLifeExtract, type LifeItem, type LifePart } from '../cityLife/extract';
import { lifebuoy, type LifeMesh } from '../cityLife/lifebuoy';
import { soar, swim } from '../cityLife/motion';

const W = () => globalThis as any;
export const MOVE_M = 6, /** How often things still waiting for their ground are asked again, ms. */ RETRY_MS = 500, MIN_ZOOM = 15, CELL_M = 100;
/** Metres round the rider that a thing is drawn at, and the most of them. */
export const REACH = { desk: { clutter: 75, bird: 110, statue: 250, most: 220 }, touch: { clutter: 45, bird: 70, statue: 150, most: 110 } } as const;
const touch = (): boolean => { try { return !!W().matchMedia?.('(pointer: coarse)')?.matches; } catch { return false; } };
export const cityLifeParts = (): Set<LifePart> => lifeParts(W().location?.search, CITY_LIFE_DEFAULT[touch() ? 'touch' : 'desk']);

type GroundBase = (p: [number, number]) => number | null | undefined;
interface Thing { item: LifeItem; x: number; y: number; kind: LifeKind }
interface Part { geometry: any; material: any; triangles: number }
interface Shown { t: Thing; z: number }
const moves = (s: Shown): boolean => s.t.item.level === 'water' || s.t.item.level === 'air';

/** A file's meshes standing upright (+z up), facing +x, `height` m high when given. */
export function modelParts(THREE: any, scene: any, model: Pick<BorrowedModel, 'height' | 'turn' | 'sink'>): Part[] {
  const parts: Part[] = [], stand = new THREE.Matrix4().makeRotationZ((model.turn ?? 0) * Math.PI / 180).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)), box = new THREE.Box3();
  scene.updateMatrixWorld(true);
  scene.traverse((o: any) => {
    if (!o.isMesh) return;
    // Packed whole numbers do not survive being turned: read them out as floats first.
    const g = new THREE.BufferGeometry();
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
      const a = o.geometry.getAttribute(name); if (!a) continue;
      const out = new Float32Array(a.count * size); for (let i = 0; i < a.count; i++) { out[i * size] = a.getX(i); out[i * size + 1] = a.getY(i); if (size === 3) out[i * size + 2] = a.getZ(i); }
      g.setAttribute(name, new THREE.BufferAttribute(out, size));
    }
    if (o.geometry.index) g.setIndex(o.geometry.index);
    g.applyMatrix4(stand.clone().multiply(o.matrixWorld)); if (!g.getAttribute('normal')) g.computeVertexNormals(); g.computeBoundingBox(); box.union(g.boundingBox);
    const own = Array.isArray(o.material) ? o.material[0] : o.material;
    const material = new THREE.MeshStandardMaterial({ map: own.map ?? null, color: own.color ?? '#ffffff', roughness: 0.8, metalness: 0, side: own.side, alphaTest: own.transparent || own.alphaTest ? 0.5 : 0 });
    parts.push({ geometry: g, material, triangles: (g.index?.count ?? g.getAttribute('position').count) / 3 });
  });
  const k = model.height ? model.height / (box.max.z - box.min.z) : 1;
  if (k !== 1) for (const p of parts) p.geometry.scale(k, k, k);
  if (model.sink !== undefined) for (const p of parts) p.geometry.translate(0, 0, -box.min.z * k - model.sink);
  for (const p of parts) p.geometry.computeBoundingBox();
  return parts;
}

export class CityLifeLayer {
  readonly debug = { ready: false, things: 0, drawn: 0, birds: 0, triangles: 0, rebuilds: 0, lastMs: 0, files: 0 };
  private readonly scene: any; private readonly transform: any; private readonly origin: any; private readonly scale: number;
  private unregister: (() => void) | null;
  private readonly cells = new Map<string, Thing[]>(); private readonly models = new Map<string, Part[] | null>(); private readonly meshes = new Map<string, any[]>();
  private readonly swimming = new Map<string, Shown[]>(); private shade: any = null; private loader: any = null;
  private at: [number, number] | null = null; private waiting = false; private farthest = 0; private triedAt = 0; private suspended = false; private groundBase: GroundBase | null = null; private waterBase: GroundBase | null = null;
  private readonly reach = touch() ? REACH.touch : REACH.desk;

  constructor(private readonly cameraMap: any, private readonly mercator: any, private readonly opts: { sharedFrame?: any; rider?: () => [number, number] | null } = {}) {
    const { THREE } = W().CanalRecallThree;
    this.scene = new THREE.Group(); this.scene.name = 'city-life';
    this.origin = mercator.MercatorCoordinate.fromLngLat([4.9, 52.37], 0); this.scale = this.origin.meterInMercatorCoordinateUnits();
    this.transform = new THREE.Matrix4().makeTranslation(this.origin.x, this.origin.y, this.origin.z).scale(new THREE.Vector3(this.scale, -this.scale, this.scale));
    this.unregister = opts.sharedFrame?.register('city-life', {
      root: this.scene, mercatorFromLocal: () => this.transform.elements,
      beforeRender: (ctx: any) => !this.suspended && ctx.zoom >= MIN_ZOOM && this.update(performance.now() / 1000),
    }, { order: 36 }) ?? null;
  }
  async load(extractPath: string): Promise<void> {
    if (!extractPath.endsWith('/amsterdam')) return;
    const parts = cityLifeParts(); if (parts.has('statue')) this.add(STATUES.map(s => ({ ...s, level: 'ground', z: 0, lean: 0 })), parts);
    if (!parts.has('clutter') && !parts.has('bird')) return;
    try {
      const res = await fetch(new URL(`${extractPath}/${CITY_LIFE_EXTRACT}`, location.href));
      if (res.ok) this.take(await res.json() as CityLifeExtract);
    } catch (error) { console.warn('City life unavailable.', error); }
  }
  take(ex: CityLifeExtract, parts = cityLifeParts()): void { this.add(decodeLife(ex), parts); }
  private add(items: readonly LifeItem[], parts: ReadonlySet<LifePart>): void {
    for (const item of items) {
      const kind = LIFE_KINDS.get(item.model); if (!kind || !parts.has(kind)) continue;
      const [x, y] = this.local(item.lng, item.lat), key = `${Math.floor(x / CELL_M)},${Math.floor(y / CELL_M)}`, cell = this.cells.get(key), t = { item, x, y, kind };
      if (cell) cell.push(t); else this.cells.set(key, [t]);
      this.farthest = Math.max(this.farthest, this.reach[kind]); this.debug.things++;
    }
    this.debug.ready = true; this.at = null; this.cameraMap.triggerRepaint?.();
  }
  setGroundBase(fn: GroundBase | null, water: GroundBase | null = null): void { this.groundBase = fn; this.waterBase = water; this.at = null; }
  refreshGroundBases(): void { this.at = null; }
  setSuspended(v: boolean): void { this.suspended = !!v; }
  remove(): void {
    this.unregister?.(); this.unregister = null;
    for (const m of [...this.meshes.values()].flat()) { this.scene.remove(m); m.dispose(); }
    for (const p of [...this.models.values()].flatMap(m => m ?? [])) { p.geometry.dispose(); p.material.map?.dispose(); p.material.dispose(); }
    if (this.shade) { this.scene.remove(this.shade); this.shade.geometry.dispose(); this.shade.material.dispose(); this.shade.dispose(); }
    this.meshes.clear(); this.models.clear(); this.cells.clear(); this.swimming.clear(); this.shade = null;
  }

  private local(lng: number, lat: number): [number, number] {
    const p = this.mercator.MercatorCoordinate.fromLngLat([lng, lat], 0);
    return [(p.x - this.origin.x) / this.scale, -(p.y - this.origin.y) / this.scale];
  }
  /** Whether anything shows; the lists follow the rider in steps of MOVE_M. */
  update(seconds: number): boolean {
    const v = this.opts.rider?.() ?? (() => { const c = this.cameraMap.getCenter?.(); return c ? [c.lng, c.lat] as [number, number] : null; })();
    if (!v || !this.cells.size) return false;
    const [x, y] = this.local(...v);
    if (!this.at || Math.hypot(x - this.at[0], y - this.at[1]) >= MOVE_M || (this.waiting && performance.now() - this.triedAt > RETRY_MS)) this.rebuild(x, y);
    if (this.swimming.size) this.move(seconds);
    return this.debug.drawn > 0;
  }
  /** The height a thing stands at, null while its ground is loading (rendererShared/knownGround.ts). */
  private foot({ item }: Thing): number | null {
    const p: [number, number] = [item.lng, item.lat], ground = this.groundBase?.(p);
    if (item.level === 'ground') return !this.groundBase ? RIDE_BASE_LIFT_M + item.z : Number.isFinite(ground ?? NaN) ? ground! + RIDE_BASE_LIFT_M + item.z : null;
    const water = this.waterBase?.(p) ?? (this.waterBase ? NaN : 0);
    return Number.isFinite(water) ? water + item.z : null;
  }
  private rebuild(x: number, y: number): void {
    const t0 = performance.now(), { most } = this.reach, far = this.farthest, n = Math.ceil(far / CELL_M), found: [number, Shown][] = [];
    this.at = [x, y]; this.waiting = false; this.triedAt = t0;
    const cx = Math.floor(x / CELL_M), cy = Math.floor(y / CELL_M);
    for (let i = cx - n; i <= cx + n; i++) for (let j = cy - n; j <= cy + n; j++) for (const t of this.cells.get(`${i},${j}`) ?? []) {
      const d = Math.hypot(t.x - x, t.y - y); if (d > this.reach[t.kind]) continue;
      const z = this.foot(t); if (z === null) { this.waiting = true; continue; }
      found.push([d, { t, z }]);
    }
    found.sort((a, b) => a[0] - b[0]); if (found.length > most) found.length = most;
    const lists = new Map<string, Shown[]>(); for (const [, s] of found) (lists.get(s.t.item.model) ?? lists.set(s.t.item.model, []).get(s.t.item.model)!).push(s);
    this.swimming.clear(); this.debug.triangles = this.debug.drawn = this.debug.birds = 0;
    for (const id of new Set([...lists.keys(), ...this.meshes.keys()])) this.fill(id, lists.get(id) ?? []);
    this.shadows(found.map(f => f[1]).filter(s => !moves(s) && s.t.item.model !== 'lifebuoy' && this.models.get(s.t.item.model)));
    this.debug.rebuilds++; this.debug.lastMs = performance.now() - t0;
  }
  private fetchModel(id: string): void {
    if (id === 'lifebuoy') { this.models.set(id, [painted(W().CanalRecallThree.THREE, lifebuoy())]); this.waiting = true; return; }
    const { THREE, GLTFLoader, MeshoptDecoder } = W().CanalRecallThree, model = BORROWED.find(m => m.id === id)!;
    this.models.set(id, null);
    this.loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    this.loader.loadAsync(new URL(`${BORROWED_DIR}/${id}.glb`, location.href).href).then((gltf: any) => {
      if (!this.unregister && this.opts.sharedFrame) return;
      const parts = modelParts(THREE, gltf.scene, model);
      if (id === 'planter_box_01') parts.push(planting(THREE));
      this.models.set(id, parts); this.debug.files++; this.at = null; this.cameraMap.triggerRepaint?.();
    }).catch((error: unknown) => console.warn(`Borrowed model ${id} unavailable.`, error));
  }
  private fill(id: string, shown: Shown[]): void {
    const { THREE } = W().CanalRecallThree, parts = this.models.get(id);
    if (parts === undefined && shown.length) this.fetchModel(id);
    if (!parts) return;
    let meshes = this.meshes.get(id);
    if (!meshes || meshes[0].instanceMatrix.count < shown.length) {
      for (const m of meshes ?? []) { this.scene.remove(m); m.dispose(); }
      meshes = parts.map(p => {
        const m = new THREE.InstancedMesh(p.geometry, p.material, Math.max(8, Math.ceil(shown.length * 1.5)));
        m.name = `city-life/${id}`; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = !!this.opts.sharedFrame; this.scene.add(m); return m;
      });
      this.meshes.set(id, meshes);
    }
    const at = new THREE.Matrix4();
    shown.forEach((s, i) => { this.pose(at, s, s.t.x, s.t.y, s.t.item.yaw); for (const m of meshes!) m.setMatrixAt(i, at); });
    for (const m of meshes) { m.count = shown.length; m.visible = shown.length > 0; m.instanceMatrix.needsUpdate = true; }
    if (shown.some(moves)) this.swimming.set(id, shown);
    this.debug.drawn += shown.length; if (shown[0]?.t.kind === 'bird') this.debug.birds += shown.length;
    this.debug.triangles += shown.length * parts.reduce((n, p) => n + p.triangles, 0);
  }
  private pose(into: any, s: Shown, x: number, y: number, yaw: number, bank = 0): void {
    const { THREE } = W().CanalRecallThree;
    into.makeRotationZ(yaw); if (bank) into.multiply(new THREE.Matrix4().makeRotationX(bank)); if (s.t.item.lean) into.multiply(new THREE.Matrix4().makeRotationY(-s.t.item.lean));
    into.setPosition(x, y, s.z);
  }
  private move(seconds: number): void {
    const { THREE } = W().CanalRecallThree, at = new THREE.Matrix4();
    for (const [id, shown] of this.swimming) {
      const meshes = this.meshes.get(id)!;
      shown.forEach((s, i) => { if (!moves(s)) return; const m = s.t.item.level === 'air' ? soar(s.t.x, s.t.y, seconds) : { ...swim(s.t.x, s.t.y, seconds), bank: 0 }; this.pose(at, s, m.x, m.y, m.yaw, m.bank); for (const mesh of meshes) mesh.setMatrixAt(i, at); });
      for (const m of meshes) m.instanceMatrix.needsUpdate = true;
    }
  }
  /** A soft dark round under each: the sun's shadow pass draws none of them. */
  private shadows(shown: Shown[]): void {
    const { THREE } = W().CanalRecallThree;
    if (!this.shade || this.shade.instanceMatrix.count < shown.length) {
      const old = this.shade, g = old?.geometry ?? shadeDisc(THREE), mat = old?.material ?? new THREE.MeshBasicMaterial({ color: '#0c0d10', transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 });
      if (old) { this.scene.remove(old); old.dispose(); }
      this.shade = new THREE.InstancedMesh(g, mat, Math.max(16, Math.ceil(shown.length * 1.5))); this.shade.name = 'city-life/shade'; this.shade.frustumCulled = false; this.scene.add(this.shade);
    }
    const m = new THREE.Matrix4(), size = new THREE.Matrix4();
    shown.forEach((s, i) => {
      const box = this.models.get(s.t.item.model)![0].geometry.boundingBox ?? (this.models.get(s.t.item.model)![0].geometry.computeBoundingBox(), this.models.get(s.t.item.model)![0].geometry.boundingBox);
      m.makeRotationZ(s.t.item.yaw).multiply(size.makeScale((box.max.x - box.min.x) * 0.68, (box.max.y - box.min.y) * 0.68, 1)).setPosition(s.t.x, s.t.y, s.z + 0.012); this.shade.setMatrixAt(i, m);
    });
    this.shade.count = shown.length; this.shade.visible = shown.length > 0; this.shade.instanceMatrix.needsUpdate = true;
  }
}
function shadeDisc(THREE: any): any {
  const pos: number[] = [], col: number[] = [], N = 14, add = (r: number, a: number, alpha: number) => { pos.push(Math.cos(a) * r, Math.sin(a) * r, 0); col.push(1, 1, 1, alpha); };
  for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, b = (i + 1) / N * 2 * Math.PI; add(0, 0, 0.6); add(0.6, a, 0.5); add(0.6, b, 0.5); add(0.6, a, 0.5); add(1, a, 0); add(1, b, 0); add(0.6, a, 0.5); add(1, b, 0); add(0.6, b, 0.5); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 4));
  return g;
}
/** The borrowed planter comes empty: three of our own tufts of leaves in it. */
function planting(THREE: any): Part {
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  // A tuft shows one side only: two at each place, back to back, to both long sides of the box.
  for (const face of [1, -1]) for (const [y, k, id] of [[-0.27, 0.62, 'mid-a'], [0, 0.72, 'deep-b'], [0.27, 0.62, 'light-a']] as const) {
    const t = tuftModel(id);
    for (let i = 0; i < t.positions.length; i += 3) { pos.push(t.positions[i + 1] * k * face, -t.positions[i] * k * face + y, t.positions[i + 2] * k + 0.42); nor.push(t.normals[i + 1] * face, -t.normals[i] * face, t.normals[i + 2]); col.push(t.colours[i], t.colours[i + 1], t.colours[i + 2]); }
  }
  return painted(THREE, { positions: pos, normals: nor, colours: col });
}
/** A mesh that carries its colours in its corners. */
function painted(THREE: any, m: LifeMesh): Part {
  const g = new THREE.BufferGeometry(); for (const [name, a] of [['position', m.positions], ['normal', m.normals], ['color', m.colours]] as const) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(a), 3));
  return { geometry: g, material: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85, metalness: 0, vertexColors: true }), triangles: m.positions.length / 9 };
}
