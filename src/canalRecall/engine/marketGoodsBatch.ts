// The stalls' goods in one draw (lane stall-variety-20261223). Twenty-five trades with up to three looks each, plain and
// close up, were 46 more instanced draws on the Cuyp than its six trades had been. One THREE.BatchedMesh holds every
// goods model instead: a stall is one instance that points at its trade's plain model, or at its look's close-up while
// the rider is near. A close-up model is built the first time a stall needs it, one a step, so a market never costs a
// long frame; until then the stall keeps its plain goods. THREE is injected.
import { MARKET_MODELS, NEAR_LOOKS } from '../markets/marketModels';
import type { MarketMesh, MarketPartId } from '../markets/stallKit';

export type GoodsItem = { part: MarketPartId; look?: number; colour: string | null };

/** Room for this many triangles at first; it grows by half when the models need more. */
const FIRST_TRIANGLES = 24_000;

/** Position as floats, normal in signed bytes, colour in 16 bits: 24 bytes a vertex for some 300,000 of them. */
export function packGeometry(THREE: any, mesh: MarketMesh): any {
  const n = mesh.positions.length / 3, normals = new Int8Array(n * 4), colours = new Uint16Array(n * 4).fill(65535), p = mesh.positions;
  for (let i = 0; i < n; i += 3) {
    const o = i * 3, ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = 127 / (Math.hypot(x, y, z) || 1);
    for (let k = 0; k < 3; k++) normals.set([Math.round(x * l), Math.round(y * l), Math.round(z * l)], (i + k) * 4);
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) colours[i * 4 + k] = Math.round(mesh.colours[i * 3 + k] * 65535);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 4, true));
  g.setAttribute('color', new THREE.BufferAttribute(colours, 4, true));
  return g;
}

export class GoodsBatch {
  readonly mesh: any;
  private readonly ids = new Map<string, number>(); private readonly triangles = new Map<string, number>();
  private items: GoodsItem[] = []; private instances: number[] = []; private near: boolean[] = [];
  private wanted = new Set<string>(); private used = 0; private room = FIRST_TRIANGLES * 3;
  constructor(private readonly THREE: any, material: any) {
    this.mesh = new THREE.BatchedMesh(64, this.room, 0, material);
    this.mesh.name = 'markets/goods'; this.mesh.frustumCulled = false; this.mesh.sortObjects = false; this.mesh.castShadow = false; this.mesh.receiveShadow = true;
  }
  /** The goods of the markets now standing, all plain until choose(). */
  fill(items: readonly GoodsItem[], matrices: readonly any[]): void {
    for (const i of this.instances) this.mesh.deleteInstance(i);
    this.items = [...items]; this.near = items.map(() => false); this.wanted.clear();
    if (items.length > this.mesh.maxInstanceCount) this.mesh.setInstanceCount(items.length);
    const col = new this.THREE.Color();
    this.instances = items.map((v, j) => {
      const far = this.far(v), i = this.mesh.addInstance(far ?? this.any());
      this.mesh.setMatrixAt(i, matrices[j]); this.mesh.setColorAt(i, col.set(v.colour ?? '#ffffff')); this.mesh.setVisibleAt(i, far !== null);
      return i;
    });
  }
  /** Show the close-up of each item flagged near, the plain model of the others. */
  choose(near: readonly boolean[]): void {
    this.wanted.clear();
    near.forEach((on, j) => {
      const key = this.keyOf(j);
      if (on && !this.ids.has(key)) this.wanted.add(key);
      if (on !== this.near[j]) { this.near[j] = on; this.show(j); }
    });
  }
  /** Build one close-up that a near stall waits for. True while there is more to build. */
  step(): boolean {
    const [key] = this.wanted;
    if (key === undefined) return false;
    this.wanted.delete(key);
    const at = key.lastIndexOf('/');
    this.add(key, NEAR_LOOKS[key.slice(0, at) as MarketPartId]![Number(key.slice(at + 1))]());
    this.near.forEach((on, j) => { if (on && this.keyOf(j) === key) this.show(j); });
    return this.wanted.size > 0;
  }
  /** Triangles of the shown models, before culling. */
  shown(): number {
    let n = 0;
    this.items.forEach((v, j) => { n += this.triangles.get(this.near[j] && this.ids.has(this.keyOf(j)) ? this.keyOf(j) : v.part) ?? 0; });
    return n;
  }
  get size(): number { return this.items.length; }
  dispose(): void { this.mesh.dispose(); }

  private keyOf(j: number): string { return `${this.items[j].part}/${this.items[j].look ?? 0}`; }
  private show(j: number): void {
    const id = this.near[j] ? this.ids.get(this.keyOf(j)) ?? this.far(this.items[j]) : this.far(this.items[j]), i = this.instances[j];
    if (id !== null) this.mesh.setGeometryIdAt(i, id);
    this.mesh.setVisibleAt(i, id !== null);
  }
  /** The plain model, or null for a part that only shows close up. */
  private far(v: GoodsItem): number | null {
    if (!this.triangles.has(v.part)) { const m = MARKET_MODELS[v.part](); this.triangles.set(v.part, m.triangles); if (m.triangles) this.add(v.part, m); }
    return this.ids.get(v.part) ?? null;
  }
  /** Some model for an instance that shows none yet. */
  private any(): number { return this.ids.values().next().value ?? this.far({ part: 'goods-produce', colour: null })!; }
  private add(key: string, mesh: MarketMesh): void {
    const vertices = mesh.triangles * 3;
    if (this.used + vertices > this.room) { this.room = Math.max(this.used + vertices, Math.round(this.room * 1.5)); this.mesh.setGeometrySize(this.room, 0); }
    const g = packGeometry(this.THREE, mesh);
    this.ids.set(key, this.mesh.addGeometry(g)); this.triangles.set(key, mesh.triangles); this.used += vertices;
    g.dispose();
  }
}
