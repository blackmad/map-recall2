// Shop interiors as a recorded scene (lane shop-interiors-20261211). The Shopfronts gallery's per-archetype rooms were
// three.js code in public/canal-drive/shopfronts.html; they now record into this IR once, and two renderers read it:
// toThree.ts (the gallery's lit three.js room) and toTris.ts (the game's flat low-poly sign-layer triangles).
//
// The recorder mirrors the slice of the three.js API the recipes use (Mesh, Group, six geometries, three materials),
// with three.js's own parameter order and defaults, so the ported recipes read as they did and mutate nodes the same way
// (`m.position.set(...)`, `m.rotation.y = a`, `m.scale.set(...)`). Frame: the gallery's, x along the front, y up,
// z toward the street (the room is z < 0). Pure: no DOM, no three.js import.

/** A canvas texture the gallery paints; `avg` is a representative colour for flat renderers. */
export type TexFn = 'board' | 'painting' | 'mirror' | 'rug' | 'poster' | 'flash' | 'spines' | 'pack' | 'crust' | 'album' | 'toybox' | 'stained';
export type TexRef = { fn: TexFn; args: unknown[]; avg: number };

export type MatKind = 'standard' | 'lambert' | 'basic';
/** A material as the gallery made it: `kind` names the three.js class; unset fields take three.js's defaults. */
export type Mat = {
  kind: MatKind;
  hex: number;
  emissive?: number;
  ei?: number;
  rough?: number;
  metal?: number;
  /** Set means transparent with this opacity. */
  opacity?: number;
  tex?: TexRef;
};
export type MatOpts = {
  color?: number;
  emissive?: number;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  transparent?: boolean;
  opacity?: number;
  map?: TexRef;
};

export type GeoKind = 'box' | 'cyl' | 'sph' | 'cone' | 'torus' | 'plane';
/** Geometry parameters, in three.js constructor order with its defaults filled in:
 *  box [w, h, d]; cyl [rt, rb, h, seg]; sph [r, wSeg, hSeg, phiStart, phiLen, thetaStart, thetaLen];
 *  cone [r, h, seg]; torus [R, tube, radSeg, tubSeg, arc]; plane [w, h]. */
export type Geo = { kind: GeoKind; params: number[] };

/** A mutable xyz triple with three.js's `set` (position, Euler rotation in XYZ order, scale). */
export class Vec3 {
  constructor(public x = 0, public y = 0, public z = 0) {}
  set(x: number, y: number, z: number): this { this.x = x; this.y = y; this.z = z; return this; }
}

export class MeshNode {
  readonly kind: GeoKind;
  readonly params: number[];
  readonly position = new Vec3();
  readonly rotation = new Vec3();
  readonly scale = new Vec3(1, 1, 1);
  constructor(geo: Geo, public mat: Mat) { this.kind = geo.kind; this.params = geo.params; }
}

export class GroupNode {
  readonly kind = 'group' as const;
  readonly children: SceneNode[] = [];
  readonly position = new Vec3();
  readonly rotation = new Vec3();
  readonly scale = new Vec3(1, 1, 1);
  add(...nodes: SceneNode[]): this { this.children.push(...nodes); return this; }
}

export type SceneNode = MeshNode | GroupNode;

const TAU = Math.PI * 2;

class BoxGeometry implements Geo {
  readonly kind = 'box' as const; readonly params: number[];
  constructor(w = 1, h = 1, d = 1) { this.params = [w, h, d]; }
}
class CylinderGeometry implements Geo {
  readonly kind = 'cyl' as const; readonly params: number[];
  constructor(rt = 1, rb = 1, h = 1, seg = 32) { this.params = [rt, rb, h, seg]; }
}
class SphereGeometry implements Geo {
  readonly kind = 'sph' as const; readonly params: number[];
  constructor(r = 1, wSeg = 32, hSeg = 16, phiStart = 0, phiLen = TAU, thetaStart = 0, thetaLen = Math.PI) {
    this.params = [r, wSeg, hSeg, phiStart, phiLen, thetaStart, thetaLen];
  }
}
class ConeGeometry implements Geo {
  readonly kind = 'cone' as const; readonly params: number[];
  constructor(r = 1, h = 1, seg = 32) { this.params = [r, h, seg]; }
}
class TorusGeometry implements Geo {
  readonly kind = 'torus' as const; readonly params: number[];
  constructor(R = 1, tube = 0.4, radSeg = 12, tubSeg = 48, arc = TAU) { this.params = [R, tube, radSeg, tubSeg, arc]; }
}
class PlaneGeometry implements Geo {
  readonly kind = 'plane' as const; readonly params: number[];
  constructor(w = 1, h = 1) { this.params = [w, h]; }
}

function matFrom(kind: MatKind, o: MatOpts): Mat {
  const m: Mat = { kind, hex: o.color ?? 0xffffff };
  if (o.emissive !== undefined) m.emissive = o.emissive;
  if (o.emissiveIntensity !== undefined) m.ei = o.emissiveIntensity;
  if (o.roughness !== undefined) m.rough = o.roughness;
  if (o.metalness !== undefined) m.metal = o.metalness;
  if (o.transparent && o.opacity !== undefined) m.opacity = o.opacity;
  if (o.map) m.tex = o.map;
  return m;
}
class MeshStandardMaterial { constructor(o: MatOpts = {}) { return matFrom('standard', o) as MeshStandardMaterial; } }
class MeshLambertMaterial { constructor(o: MatOpts = {}) { return matFrom('lambert', o) as MeshLambertMaterial; } }
class MeshBasicMaterial { constructor(o: MatOpts = {}) { return matFrom('basic', o) as MeshBasicMaterial; } }

/** The three.js-shaped namespace the ported recipes call as `THREE`. */
export const IR_THREE = {
  Group: GroupNode,
  Mesh: MeshNode as new (geo: Geo, mat: Mat) => MeshNode,
  BoxGeometry, CylinderGeometry, SphereGeometry, ConeGeometry, TorusGeometry, PlaneGeometry,
  MeshStandardMaterial: MeshStandardMaterial as unknown as new (o?: MatOpts) => Mat,
  MeshLambertMaterial: MeshLambertMaterial as unknown as new (o?: MatOpts) => Mat,
  MeshBasicMaterial: MeshBasicMaterial as unknown as new (o?: MatOpts) => Mat,
};
export type IrThree = typeof IR_THREE;

/** Records one scene under `root`. The helpers add to the root; `three` is the namespace for code written as three.js. */
export class Recorder {
  readonly root = new GroupNode();
  readonly three: IrThree = IR_THREE;
  mat(o: MatOpts = {}, kind: MatKind = 'standard'): Mat { return matFrom(kind, o); }
  private put(geo: Geo, mat: Mat, x: number, y: number, z: number, parent: GroupNode): MeshNode {
    const m = new MeshNode(geo, mat); m.position.set(x, y, z); parent.add(m); return m;
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, mat: Mat, parent = this.root): MeshNode { return this.put(new BoxGeometry(w, h, d), mat, x, y, z, parent); }
  cyl(rt: number, rb: number, h: number, x: number, y: number, z: number, mat: Mat, seg = 12, parent = this.root): MeshNode { return this.put(new CylinderGeometry(rt, rb, h, seg), mat, x, y, z, parent); }
  sph(r: number, x: number, y: number, z: number, mat: Mat, wSeg = 12, hSeg = 10, parent = this.root): MeshNode { return this.put(new SphereGeometry(r, wSeg, hSeg), mat, x, y, z, parent); }
  cone(r: number, h: number, x: number, y: number, z: number, mat: Mat, seg = 8, parent = this.root): MeshNode { return this.put(new ConeGeometry(r, h, seg), mat, x, y, z, parent); }
  torus(R: number, tube: number, x: number, y: number, z: number, mat: Mat, radSeg = 8, tubSeg = 12, parent = this.root): MeshNode { return this.put(new TorusGeometry(R, tube, radSeg, tubSeg), mat, x, y, z, parent); }
  plane(w: number, h: number, x: number, y: number, z: number, mat: Mat, parent = this.root): MeshNode { return this.put(new PlaneGeometry(w, h), mat, x, y, z, parent); }
  group(parent: GroupNode | null = this.root): GroupNode { const g = new GroupNode(); if (parent) parent.add(g); return g; }
  add(...nodes: SceneNode[]): this { this.root.add(...nodes); return this; }
}

/** Every mesh in a tree, depth first. */
export function meshCount(n: SceneNode): number {
  return n.kind === 'group' ? n.children.reduce((s, c) => s + meshCount(c), 0) : 1;
}
