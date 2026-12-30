// Nearby hand-made models drawn together (full and lod1 levels under the city look), in pages of a fixed size.
//
// A page is one THREE.BatchedMesh: the models on it are drawn with one multi-draw call. Gemini's first version (draft
// PR 1019) kept one bucket per material that grew by half again whenever it was full and shrank when models left: 23 to
// 25 new allocations, each copying everything again, before a phone view had even settled. Here nothing ever grows,
// shrinks or moves. A page is allocated once at its full size; a model that does not fit goes on another page, and one
// that is too large for a page, or for which no page may be added, keeps its own draw.
//
// - Room: models are laid down one after the other. A model that goes leaves its place, which the next one that fits takes
//   over; places are never moved up, so the only bytes sent are the new model's. An emptied page starts over from its
//   beginning; one empty page per kind is kept, a second is freed.
// - Memory: three.js needs a page's arrays on the CPU for as long as the page can change. So that a model is not held
//   twice, its attributes become views into the page (picking, the brick foot and a dissolve read them as before). The
//   index stays the model's own, because the page's is numbered from the start of the page.
// - A model that must draw itself for a while (a dissolve, a highlight) is only hidden here and keeps its place.
//
// Precision and winding: as LandmarkBatch, instance matrices are relative to `origin` (float32 would step 1.5 m in
// Mercator space). Mercator mirrors, and a BatchedMesh takes its winding from its own matrix, so the page is mirrored
// (scale y -1) and every instance mirrored back.

import { isDepthFadeOptOut } from '../look/depthFade.ts';
import { ensureGeometryBounds, pageFastBounds } from '../rendererShared/fastBounds.ts';

export interface NearPagesOptions {
  /** The parent the pages join (the landmark root: Mercator space). */
  parent: any;
  origin: readonly [number, number, number];
  material(key: string): any;
  /** Called once per new page, when its first model is on it (shadows, precompile). */
  configure?(mesh: any, key: string): void;
  /** Vertices of a page. Up to 65,535 the page's index takes two bytes a corner instead of four. */
  pageVertices?: number;
  pageIndices?: number;
  pageModels?: number;
  /** Pages of all kinds together: past it a model keeps its own draw. */
  maxPages?: number;
}

export interface NearPagesStats {
  pages: number; emptyPages: number; models: number; visible: number;
  vertexCapacity: number; verticesUsed: number; indexCapacity: number; indicesUsed: number;
  /** Bytes the pages hold, on the page and again on the graphics card. */
  bytes: number;
  /** Pages allocated since the start, and models refused for want of room. */
  allocated: number; refused: number;
}

interface Place { geometryId: number; vertices: number; indices: number }
interface Page { key: string; mesh: any; free: Place[]; live: number; places: number; tailVertices: number; tailIndices: number; configured: boolean; bytes: number }
interface Slot { page: Page; place: Place; instanceId: number; geometry: any; vertices: number; indices: number; visible: boolean }

export const PAGE_VERTICES = 65_535;
export const PAGE_INDICES = 131_072;
export const PAGE_MODELS = 48;
export const MAX_PAGES = 16;

export class NearPages {
  private readonly o: Required<Omit<NearPagesOptions, 'configure'>> & Pick<NearPagesOptions, 'configure'>;
  private readonly pages = new Map<string, Page[]>();
  private readonly slots = new Map<string, Slot>();
  private readonly scratch: any;
  private depthBias = 0;
  private allocated = 0;
  private refused = 0;

  constructor(private readonly THREE: any, options: NearPagesOptions) {
    this.o = { pageVertices: PAGE_VERTICES, pageIndices: PAGE_INDICES, pageModels: PAGE_MODELS, maxPages: MAX_PAGES, ...options };
    this.scratch = new THREE.Matrix4();
  }

  has(id: string): boolean { return this.slots.has(id); }
  meshes(): any[] { return [...this.pages.values()].flat().map(p => p.mesh); }

  /** Whether a geometry can ever be on a page: such a one keeps its arrays, any other lets them go as before. */
  fits(geometry: any): boolean {
    return (geometry?.attributes?.position?.count ?? Infinity) <= this.o.pageVertices && (geometry.getIndex?.()?.count ?? 0) <= this.o.pageIndices;
  }

  /** Puts a model on a page, or shows it again where it already lies. False: it draws itself. */
  add(id: string, key: string, geometry: any, matrixInParent: any): boolean {
    const had = this.slots.get(id);
    if (had && had.geometry === geometry && had.page.key === key) { this.setMatrix(id, matrixInParent); this.setVisible(id, true); return true; }
    if (had) this.remove(id);
    const vertices = geometry?.getAttribute?.('position')?.array?.length ? geometry.getAttribute('position').count : 0;
    const indices = geometry?.getIndex?.()?.count ?? 0;
    if (!vertices || !this.fits(geometry)) return false;
    if (!geometry.boundingSphere && (!pageFastBounds() || !ensureGeometryBounds(this.THREE, geometry))) geometry.computeBoundingSphere();
    trimArrays(geometry);
    const list = this.pages.get(key) ?? [];
    let page: Page | undefined, place: Place | undefined;
    for (const p of list) {
      if (p.live >= this.o.pageModels || !sameLayout(p.mesh, geometry)) continue;
      // The tightest place left behind on any page, before new ground on one.
      for (const f of p.free) if (f.vertices >= vertices && f.indices >= indices && (!place || f.vertices < place.vertices)) { page = p; place = f; }
    }
    if (!place) page = list.find(p => p.places < this.o.pageModels && p.tailVertices >= vertices && p.tailIndices >= indices && sameLayout(p.mesh, geometry));
    if (!page) {
      if (this.count() >= this.o.maxPages) { this.refused++; return false; }
      page = this.newPage(key, geometry);
    }
    const { mesh } = page;
    if (place) {
      page.free.splice(page.free.indexOf(place), 1);
      mesh.setGeometryAt(place.geometryId, geometry);
    } else {
      place = { geometryId: mesh.addGeometry(geometry, vertices, indices), vertices, indices };
      page.places++; page.tailVertices -= vertices; page.tailIndices -= indices;
    }
    this.lend(page, place, geometry);
    const instanceId = mesh.addInstance(place.geometryId);
    page.live++;
    this.slots.set(id, { page, place, instanceId, geometry, vertices, indices, visible: true });
    this.setMatrix(id, matrixInParent);
    if (!page.configured) { page.configured = true; page.bytes = bytesOf(mesh); this.o.configure?.(mesh, key); }
    return true;
  }

  /** The model's attributes read from the page from now on. */
  private lend(page: Page, place: Place, geometry: any): void {
    const start = page.mesh.getGeometryRangeAt(place.geometryId).vertexStart;
    for (const [name, a] of Object.entries<any>(geometry.attributes)) {
      const from = start * a.itemSize;
      a.array = page.mesh.geometry.attributes[name].array.subarray(from, from + a.count * a.itemSize);
    }
  }

  touchGeometry(geometry: any, name: string): void { for (const [id, slot] of this.slots) if (slot.geometry === geometry) this.touch(id, name); }

  /** An attribute was rewritten (the brick foot follows the relief): sends that model's part of it, nothing else. */
  touch(id: string, name: string): void {
    const slot = this.slots.get(id), a = slot?.geometry.attributes[name], on = slot?.page.mesh.geometry.attributes[name];
    if (!slot || !a || !on) return;
    const start = slot.page.mesh.getGeometryRangeAt(slot.place.geometryId).vertexStart * a.itemSize, length = a.count * a.itemSize;
    if (a.array.buffer !== on.array.buffer) { on.array.set(a.array.subarray(0, length), start); a.array = on.array.subarray(start, start + length); }
    on.addUpdateRange(start, length);
    on.needsUpdate = true;
  }

  /** For good (its model is thrown away): the next model that fits takes the place, and with it the arrays. */
  remove(id: string): boolean {
    const slot = this.slots.get(id);
    if (!slot) return false;
    const { page } = slot;
    this.slots.delete(id);
    page.mesh.deleteInstance(slot.instanceId);
    page.free.push(slot.place);
    if (--page.live) return true;
    const list = this.pages.get(page.key)!;
    if (list.some(p => p !== page && !p.live)) { list.splice(list.indexOf(page), 1); this.disposePage(page); return true; }
    // Nothing on it: every place goes and the page starts over. `optimize` has nothing to move, it only winds back.
    for (const f of page.free) page.mesh.deleteGeometry(f.geometryId);
    page.mesh.optimize();
    page.free = []; page.places = 0; page.tailVertices = this.o.pageVertices; page.tailIndices = this.o.pageIndices;
    return true;
  }

  /** Before a geometry is thrown away: its places are given back. */
  forget(geometry: any): void { for (const [id, slot] of this.slots) if (slot.geometry === geometry) this.remove(id); }

  setMatrix(id: string, matrixInParent: any): void {
    const slot = this.slots.get(id);
    if (!slot) return;
    const m = this.scratch.copy(matrixInParent), e = m.elements, [ox, oy, oz] = this.o.origin;
    e[12] -= ox * e[15]; e[13] -= oy * e[15]; e[14] -= oz * e[15];
    e[1] = -e[1]; e[5] = -e[5]; e[9] = -e[9]; e[13] = -e[13];
    slot.page.mesh.setMatrixAt(slot.instanceId, m);
  }

  setVisible(id: string, visible: boolean): void {
    const slot = this.slots.get(id);
    if (!slot || slot.visible === visible) return;
    slot.visible = visible;
    slot.page.mesh.setVisibleAt(slot.instanceId, visible);
  }

  setDepthBias(bias: number): void {
    if (bias === this.depthBias) return;
    this.depthBias = bias;
    for (const mesh of this.meshes()) this.applyDepthBias(mesh.material);
  }

  stats(): NearPagesStats {
    const all = [...this.pages.values()].flat(), slots = [...this.slots.values()];
    return {
      pages: all.length, emptyPages: all.filter(p => !p.live).length, models: slots.length, visible: slots.filter(s => s.visible).length,
      vertexCapacity: all.length * this.o.pageVertices, verticesUsed: slots.reduce((n, s) => n + s.vertices, 0),
      indexCapacity: all.length * this.o.pageIndices, indicesUsed: slots.reduce((n, s) => n + s.indices, 0),
      bytes: all.reduce((n, p) => n + p.bytes, 0), allocated: this.allocated, refused: this.refused,
    };
  }

  dispose(): void {
    for (const page of [...this.pages.values()].flat()) this.disposePage(page);
    this.pages.clear(); this.slots.clear();
  }

  private count(): number { let n = 0; for (const list of this.pages.values()) n += list.length; return n; }

  private newPage(key: string, geometry: any): Page {
    const material = this.o.material(key);
    this.applyDepthBias(material);
    const { pageVertices, pageIndices, pageModels } = this.o;
    const mesh = new this.THREE.BatchedMesh(pageModels, pageVertices, geometry.getIndex() ? pageIndices : 0, material);
    mesh.name = `near-page ${key}`;
    mesh.position.set(...this.o.origin);
    mesh.scale.set(1, -1, 1);
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false; // its models are culled one by one
    this.o.parent.add(mesh);
    const page: Page = { key, mesh, free: [], live: 0, places: 0, tailVertices: pageVertices, tailIndices: pageIndices, configured: false, bytes: 0 };
    const list = this.pages.get(key);
    if (list) list.push(page); else this.pages.set(key, [page]);
    this.allocated++;
    return page;
  }

  private disposePage(page: Page): void {
    page.mesh.parent?.remove(page.mesh);
    page.mesh.dispose();
    page.mesh.material?.dispose?.();
  }

  private applyDepthBias(material: any): void {
    if (!material) return;
    material.polygonOffset = this.depthBias !== 0;
    material.polygonOffsetFactor = 0;
    material.polygonOffsetUnits = this.depthBias * 4096;
    material.needsUpdate = true;
  }
}

function bytesOf(mesh: any): number {
  return Object.values<any>(mesh.geometry.attributes).reduce((n, a) => n + a.array.byteLength, mesh.geometry.index?.array.byteLength ?? 0);
}

/** BatchedMesh copies whole arrays: one with spare room behind its last vertex would run over the place it is given. */
function trimArrays(geometry: any): void {
  for (const a of [...Object.values<any>(geometry.attributes), geometry.getIndex()]) if (a && a.array.length > a.count * a.itemSize) a.array = a.array.subarray(0, a.count * a.itemSize);
}

/** Every geometry on a page has the page's attributes: names, sizes, types, and an index or none. */
function sameLayout(mesh: any, geometry: any): boolean {
  const own = mesh.geometry;
  return !own.getAttribute('position') || layoutKey(own, false) === layoutKey(geometry, false);
}

function layoutKey(geometry: any, checkArrays: boolean): string | null {
  const parts = [geometry.getIndex() ? 'i' : 'n'];
  for (const name of Object.keys(geometry.attributes).sort()) {
    const a = geometry.attributes[name];
    if (checkArrays && (a.isInterleavedBufferAttribute || !a.array || a.array.length < a.count * a.itemSize)) return null;
    parts.push(`${name}:${a.itemSize}:${a.normalized ? 1 : 0}:${a.array.constructor.name}`);
  }
  return parts.join('|');
}

const OWN_MAPS = ['map', 'alphaMap', 'aoMap', 'lightMap', 'emissiveMap', 'bumpMap', 'normalMap', 'displacementMap'] as const;

export interface NearKey { key: string; material: any; castShadow: boolean; receiveShadow: boolean; renderOrder: number }

/**
 * Which kind of page a mesh of a `full` or `lod1` level belongs on, or null when it must draw itself: anything that
 * moves, is transparent, has a texture of its own, lacks its arrays, or is hidden for a reason of its own.
 */
export function nearKeyOf(mesh: any, root: any, shadows: boolean): NearKey | null {
  if (!mesh?.isMesh || mesh.isInstancedMesh || mesh.isSkinnedMesh || mesh.isBatchedMesh || mesh.children?.length || mesh.customDepthMaterial) return null;
  if (!mesh.visible && !mesh.userData?.onNearPage) return null;
  for (let p = mesh; p; p = p.parent) {
    if (p.userData?.animated || (p !== mesh && p.visible === false)) return null;
    if (p === root) break;
  }
  const g = mesh.geometry, m = mesh.material;
  if (!g?.attributes?.position?.count || g.groups?.length || Object.values<any>(g.morphAttributes ?? {}).some(l => l?.length)) return null;
  if (g.userData?.pandRanges || g.drawRange.start !== 0 || Number.isFinite(g.drawRange.count)) return null;
  if (!m || Array.isArray(m) || m.visible === false || m.wireframe || m.transparent || (m.opacity ?? 1) < 1 || m.depthWrite === false) return null;
  if (!m.userData?.cityLook || m.userData.cityVariant?.highlight || m.userData.cityVariant?.dim || OWN_MAPS.some(k => m[k])) return null;
  const layout = layoutKey(g, true);
  if (!layout) return null;
  const castShadow = shadows && !!mesh.castShadow, receiveShadow = shadows && !!mesh.receiveShadow, renderOrder = mesh.renderOrder || 0;
  return { key: `${m.uuid}|${isDepthFadeOptOut(m) ? 'noFade' : 'fade'}|${+castShadow}${+receiveShadow}|${renderOrder}|${layout}`, material: m, castShadow, receiveShadow, renderOrder };
}
