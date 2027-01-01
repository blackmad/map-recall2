/**
 * The plants that generated houses and houseboats draw themselves: flowers in window boxes (facadeExtraCore.ts `flowers`),
 * pots and roof boxes on boats (houseboatVolumes.ts `bush`), potted trees at shop doors (storefrontPlanter.ts, `planterBox`). A house's mesh can hold only a few flat triangles for each, so
 * where such a chunk is installed those triangles are folded away and a real plant (the free models' leaves and flowers in
 * fronts.bin) stands in their place, one draw a kind and chunk. `?freePlants=0`: the triangles as before.
 * The plants follow their house when it is lifted onto its relief or hidden.
 */
import { BLOSSOMS, FLOWER_LEAVES } from '../facadeExtraCore';
import { BUSH_LEAF, BUSH_PLAIN } from '../houseboatVolumes';
import { PLANTER_BOX_CROWN_TRIS, PLANTER_BOX_STEM } from '../shopProps/props';
import { STOREFRONT_PLANTER_CROWN_TRIS, STOREFRONT_PLANTER_STEM } from '../storefrontPlanter';
import { HIDDEN } from '../look/highlight';
import { softLeafEdges } from '../look/leafEdges';
import { calmFar, freePlantsOn, KEEP_NORMAL, loadPack, packTexture, type PlantPack } from './pack';

/** What a chunk draws: a box is eight triangles in a row, a bush eighteen; three corners each. */
const BOX_CORNERS = 3 * (4 + BLOSSOMS), BUSH_CORNERS = 3 * 18;
export type PlantModel = 'window-box/near' | 'plant-flower/near' | 'plant-mound/near' | 'plant-mound/mid';
export interface HousePlant {
  /** Its shape in the pack. */ model: PlantModel;
  /** Its corners in the chunk, and how far the first stands above `z`. */ at: number; corners: number; low: number;
  /** Where it stands, chunk metres, and its size: a box's `deep` and `high` are its own. */ x: number; y: number; z: number; width: number; deep: number; high: number;
  /** Outward direction. */ nx: number; ny: number;
  /** Its flowers' (a mound's: its leaves') colour, 0 to 255. */ colour: [number, number, number];
}
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const painted = (tints: Uint8Array, hex: string) => { const [r, g, b] = rgb(hex); return (v: number) => tints[4 * v] === r && tints[4 * v + 1] === g && tints[4 * v + 2] === b; };
const tint = (tints: Uint8Array, v: number): [number, number, number] => [tints[4 * v], tints[4 * v + 1], tints[4 * v + 2]];

/** The window boxes of a chunk of facade parts, found by the colour of their leaves and the shape `flowers` gives them. */
export function findFlowerBoxes(positions: Float32Array, tints: Uint8Array): HousePlant[] {
  const leaf = painted(tints, FLOWER_LEAVES), out: HousePlant[] = [], n = tints.length / 4;
  for (let v = 0; v + BOX_CORNERS <= n; v += 3) {
    if (!leaf(v) || !leaf(v + 11) || leaf(v + 12)) continue;
    // The first triangle: the two lower front corners and one of the ridge's.
    const p = [0, 1, 2].map(k => [positions[3 * (v + k)], positions[3 * (v + k) + 1], positions[3 * (v + k) + 2]]), ridge = p.reduce((a, q) => (q[2] > a[2] ? q : a)), [a, c] = p.filter(q => q !== ridge);
    const width = Math.hypot(c[0] - a[0], c[1] - a[1]); if (width < 0.1) continue;
    let nx = (c[1] - a[1]) / width, ny = (a[0] - c[0]) / width; if ((a[0] - ridge[0]) * nx + (a[1] - ridge[1]) * ny < 0) { nx = -nx; ny = -ny; }
    out.push({ model: 'window-box/near', at: v, corners: BOX_CORNERS, low: positions[3 * v + 2] - a[2], x: (a[0] + c[0]) / 2, y: (a[1] + c[1]) / 2, z: a[2], width, deep: 1, high: 1, nx, ny, colour: tint(tints, v + 12) });
    v += BOX_CORNERS - 3;
  }
  return out;
}
/** The bushes of a chunk of boats: six times two leaf triangles and a top, every second top in the flowers' colour. */
export function findBushes(positions: Float32Array, tints: Uint8Array): HousePlant[] {
  const leaf = painted(tints, BUSH_LEAF), plain = rgb(BUSH_PLAIN).join(), out: HousePlant[] = [], n = tints.length / 4;
  for (let v = 0; v + BUSH_CORNERS <= n; v += 3) {
    let is = true; for (let t = 0; t < 18 && is; t++) is = t % 6 === 5 ? !leaf(v + 3 * t) && tint(tints, v + 3 * t).join() === tint(tints, v + 15).join() : leaf(v + 3 * t);
    if (!is) continue;
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < BUSH_CORNERS; k++) for (let q = 0; q < 3; q++) { const w = positions[3 * (v + k) + q]; lo[q] = Math.min(lo[q], w); hi[q] = Math.max(hi[q], w); }
    const top = tint(tints, v + 15), green = top.join() === plain, colour = green ? rgb(BUSH_LEAF) : top, width = Math.max(hi[0] - lo[0], hi[1] - lo[1]);
    out.push({ model: green ? 'plant-mound/near' : 'plant-flower/near', at: v, corners: BUSH_CORNERS, low: positions[3 * v + 2] - lo[2], x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, z: lo[2], width, deep: width, high: hi[2] - lo[2], nx: 0, ny: 1, colour });
    v += BUSH_CORNERS - 3;
  }
  return out;
}
/** The potted trees at shop doors, each told by its stem: two triangles of one brown and two of another, then the crown. */
const POTTED = [
  { stem: STOREFRONT_PLANTER_STEM, crown: 3 * STOREFRONT_PLANTER_CROWN_TRIS, below: 0.06, wide: 1, model: 'plant-mound/near' as PlantModel },
  // A third of a metre wide and up to 2,700 in a z14 tile, so the cheaper ball. It sits on the pot's rim, over the stem: a ball on a stick this small looked like a toy.
  { stem: PLANTER_BOX_STEM, crown: 3 * PLANTER_BOX_CROWN_TRIS, below: 0.1, wide: 1.3, model: 'plant-mound/mid' as PlantModel },
].map(k => ({ ...k, stem: k.stem.map(rgb) }));
/**
 * Those trees' crowns in a chunk of walls or of kits (storefrontPlanter.ts, shopProps/props.ts `planterBox`). Pot and stem stay.
 * Read triangle by triangle: a wall chunk shares corners inside a quad.
 */
export function findPottedTrees(positions: Float32Array, tints: Uint8Array, indices: ArrayLike<number>): HousePlant[] {
  const out: HousePlant[] = [], n = indices.length;
  const is = (corner: number, [r, g, b]: [number, number, number]) => { const v = 4 * indices[corner]; return tints[v] === r && tints[v + 1] === g && tints[v + 2] === b; };
  for (let i = 0; i + 12 <= n; i += 3) {
    const kind = POTTED.find(k => is(i, k.stem[0]) && is(i + 3, k.stem[0]) && is(i + 6, k.stem[1]) && is(i + 9, k.stem[1])); if (!kind || i + 12 + kind.crown > n) continue;
    const from = i + 12, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], colour = [0, 0, 0];
    let at = Infinity, end = -1;
    for (let k = from; k < from + kind.crown; k++) {
      const v = indices[k]; at = Math.min(at, v); end = Math.max(end, v);
      for (let q = 0; q < 3; q++) { const w = positions[3 * v + q]; lo[q] = Math.min(lo[q], w); hi[q] = Math.max(hi[q], w); colour[q] += tints[4 * v + q] / kind.crown; }
    }
    const width = Math.max(hi[0] - lo[0], hi[1] - lo[1]), z = lo[2] - kind.below, turn = lo[0] * 7 + lo[1] * 11;
    // The crown's own corners stand together and are no wider than a small tree's.
    if (width < 0.2 || width > 1.6 || end - at >= kind.crown) continue;
    out.push({ model: kind.model, at, corners: end - at + 1, low: positions[3 * at + 2] - z, x: (lo[0] + hi[0]) / 2, y: (lo[1] + hi[1]) / 2, z, width: width * kind.wide, deep: width * kind.wide, high: hi[2] - z, nx: Math.sin(turn), ny: Math.cos(turn), colour: colour.map(Math.round) as [number, number, number] });
    i = from + kind.crown - 3;
  }
  return out;
}
/** Their triangles drawn to nothing: every corner on the first one, which still tells the plant's height. */
export function foldPlants(positions: Float32Array, plants: readonly HousePlant[]): void {
  for (const b of plants) for (let k = 1; k < b.corners; k++) for (let q = 0; q < 3; q++) positions[3 * (b.at + k) + q] = positions[3 * b.at + q];
}

/** The shapes and the one leaf material these plants are drawn with, read once a page and never disposed. */
export class PlantParts {
  private pack: PlantPack | null = null; private readonly shapes = new Map<string, any>(); private material: any = null;
  constructor(private readonly THREE: any, private readonly root: string) {}
  get here(): boolean { return !!this.pack; }
  /** Whether they can be drawn, once read. */
  async ready(): Promise<boolean> { this.pack ??= await loadPack(this.root); return this.here; }

  shape(model: string): any {
    let g = this.shapes.get(model); if (g) return g;
    const m = this.pack!.meshes.get(model)!; g = new this.THREE.BufferGeometry();
    for (const [name, a, size] of [['position', m.positions, 3], ['normal', m.normals, 3], ['color', m.colours, 3], ['uv', m.uvs, 2], ['bark', m.bark, 1]] as const) g.setAttribute(name, new this.THREE.BufferAttribute(a, size));
    this.shapes.set(model, g); return g;
  }
  leaves(): any {
    if (this.material) return this.material;
    const { THREE } = this, m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, vertexColors: true, map: packTexture(THREE, this.pack!), alphaTest: 0.4 });
    m.onBeforeCompile = (shader: any) => {
      shader.vertexShader = 'attribute float bark;\n' + shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = mix(vColor.rgb, color.rgb, bark);');
      shader.fragmentShader = calmFar(shader.fragmentShader).replace('#include <normal_fragment_begin>', KEEP_NORMAL(THREE.ShaderChunk.normal_fragment_begin));
    };
    m.customProgramCacheKey = () => 'canal-house-plants';
    return (this.material = softLeafEdges(m));
  }
}

type Held = { mesh: any; plants: HousePlant[] };
export class HousePlants {
  private readonly parts: PlantParts; private asked = false; private warmed = false; private readonly waiting = new Map<any, HousePlant[]>();
  constructor(private readonly THREE: any, root: string, private readonly arrived: () => void, private readonly compile?: (mesh: any) => Promise<void>) { this.parts = new PlantParts(THREE, root); }
  static on = (): boolean => freePlantsOn('boxes');

  /** Plants for a chunk's mesh, over triangles already folded away. */
  plant(chunk: any, all: HousePlant[]): void {
    if (!all.length) return;
    if (!this.parts.here || !this.warmed) {
      this.waiting.set(chunk, all);
      if (!this.asked) {
        this.asked = true;
        void this.parts.ready().then(async ok => {
          if (!ok) return;
          if (this.compile) {
            const firstModel = [...this.waiting.values()][0]?.[0]?.model;
            if (firstModel) {
              const probe = new this.THREE.InstancedMesh(this.parts.shape(firstModel), this.parts.leaves(), 1);
              probe.setColorAt(0, new this.THREE.Color(1, 1, 1));
              probe.castShadow = false; probe.receiveShadow = true;
              await this.compile(probe);
              probe.dispose();
            }
          }
          this.warmed = true;
          for (const [c, a] of this.waiting) this.plant(c, a);
          this.waiting.clear();
          this.arrived();
        });
      }
      return;
    }
    const { THREE } = this, colour = new THREE.Color(), held: Held[] = [];
    for (const model of new Set(all.map(p => p.model))) {
      const plants = all.filter(p => p.model === model), mesh = new THREE.InstancedMesh(this.parts.shape(model), this.parts.leaves(), plants.length);
      plants.forEach((p, i) => mesh.setColorAt(i, colour.setRGB(p.colour[0] / 255, p.colour[1] / 255, p.colour[2] / 255, THREE.SRGBColorSpace)));
      mesh.castShadow = false; mesh.receiveShadow = true; mesh.name = 'house-plants'; chunk.add(mesh); held.push({ mesh, plants });
    }
    chunk.userData.housePlants = held; this.follow(chunk);
  }
  /** After a chunk's houses were lifted or hidden. */
  follow(chunk: any): void {
    const held = chunk?.userData?.housePlants as Held[] | undefined; if (!held) return;
    const place = new this.THREE.Matrix4(), positions = chunk.geometry.getAttribute('position')?.array as Float32Array | null, hidden = chunk.geometry.getAttribute('hidden')?.array as Uint8Array | undefined;
    for (const { mesh, plants } of held) {
      plants.forEach((p, i) => {
        if (positions) p.z = positions[3 * p.at + 2] - p.low;
        const on = hidden && (hidden[p.at] === HIDDEN.hide || hidden[p.at] === HIDDEN.ghost) ? 0 : 1, w = p.width * on, d = p.deep * on;
        // x along the wall, y out of it, z up.
        mesh.setMatrixAt(i, place.set(p.ny * w, p.nx * d, 0, p.x, -p.nx * w, p.ny * d, 0, p.y, 0, 0, p.high * on, p.z, 0, 0, 0, 1));
      });
      mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere();
    }
  }
  drop(chunk: any): void {
    this.waiting.delete(chunk);
    for (const { mesh } of (chunk?.userData?.housePlants as Held[] | undefined) ?? []) { chunk.remove(mesh); mesh.dispose(); }
    if (chunk?.userData) chunk.userData.housePlants = undefined;
  }
}
