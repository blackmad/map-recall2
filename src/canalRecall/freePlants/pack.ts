/**
 * The free plant models. The small plants are on since 2026-12-25: `boxes` (window boxes, pots) and
 * `beds` (bushes, hedges, café planters, climbers, flower beds) everywhere, the grown `trees` not on a touch device. Until 2026-12-26 a phone had no
 * `beds` either: bare green blocks in the café planters and hedges of cut paper (David: "Plants in planters look very weird. Hedges look weird").
 * It has the pack for its window boxes anyway, so they cost it little memory; it draws them close by only (each layer's touch ranges).
 * `?freePlants=all` draws everything, `=trees`, `=boxes` or `=beds` one part, `=fronts` boxes and beds, `=0` none.
 * Trees grown by EZ-Tree (MIT, grownTrees.ts) and plants from Quaternius' Stylized Nature MegaKit (CC0) take the place of
 * our own models at the same spots and sizes. scripts/free-plants/ writes the extract. Pure but for the two loaders.
 */
export const FREE_PLANTS_EXTRACT = 'free-plants-v1';
export type PlantPart = 'trees' | 'boxes' | 'beds';
export function freePlantsOn(part: PlantPart, search?: string, g: any = globalThis): boolean {
  let v: string | null = null;
  try { v = new URLSearchParams(search ?? g.location?.search ?? '').get('freePlants'); } catch { /* no page */ }
  if (v === 'all' || v === part) return true;
  if (v === 'fronts') return part !== 'trees';
  if (v === '0' || v === 'trees' || v === 'boxes' || v === 'beds') return false;
  return part !== 'trees' || !g.matchMedia?.('(pointer: coarse)')?.matches;
}

/** Triangles with three corners each; `bark` 1: the vertex colour is the thing's own, else it multiplies the tint. */
export interface PlantMesh { positions: Float32Array; normals: Float32Array; colours: Float32Array; bark: Float32Array; uvs: Float32Array; triangles: number }
/** As stored: corners shared between triangles. */
export interface IndexedMesh { positions: number[]; normals: number[]; colours: number[]; bark: number[]; uvs: number[]; index: number[] }
interface Entry { name: string; vertices: number; indices: number; scale: number }

/** Vertex colours run to this, so a sunlit leaf can be lighter than its tint. */
const COLOUR_MAX = 4;
const STRIDE = 6 + 3 + 4 + 4, clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, Math.round(v)));

/** 17 bytes a corner: place 16 bit, normal 8, colour and bark 8, picture 16; then 16-bit indices. */
export function encodePack(meshes: ReadonlyMap<string, IndexedMesh>): Uint8Array {
  const entries: Entry[] = [], parts: Uint8Array[] = [];
  for (const [name, m] of meshes) {
    const n = m.positions.length / 3;
    if (n > 65536) throw new Error(`${name}: ${n} corners, more than 16 bits`);
    const scale = m.positions.reduce((s, v) => Math.max(s, Math.abs(v)), 1e-6), b = new Uint8Array(n * STRIDE + m.index.length * 2), view = new DataView(b.buffer);
    // Each field in a run of its own: they pack better than mixed.
    for (let i = 0; i < 3 * n; i++) { view.setInt16(2 * i, clamp(m.positions[i] / scale * 32767, -32767, 32767), true); view.setInt8(6 * n + i, clamp(m.normals[i] * 127, -127, 127)); }
    for (let i = 0; i < n; i++) {
      for (let q = 0; q < 3; q++) b[9 * n + 4 * i + q] = clamp(m.colours[3 * i + q] / COLOUR_MAX * 255, 0, 255);
      b[9 * n + 4 * i + 3] = clamp(m.bark[i] * 255, 0, 255);
      for (let q = 0; q < 2; q++) view.setUint16(13 * n + 4 * i + 2 * q, clamp(m.uvs[2 * i + q] * 65535, 0, 65535), true);
    }
    m.index.forEach((v, i) => view.setUint16(n * STRIDE + 2 * i, v, true));
    entries.push({ name, vertices: n, indices: m.index.length, scale }); parts.push(b);
  }
  const head = new TextEncoder().encode(JSON.stringify(entries)), out = new Uint8Array(4 + head.length + parts.reduce((s, p) => s + p.length, 0));
  new DataView(out.buffer).setUint32(0, head.length, true); out.set(head, 4);
  let at = 4 + head.length; for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

export function decodePack(bytes: Uint8Array): Map<string, PlantMesh> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), headed = view.getUint32(0, true), out = new Map<string, PlantMesh>();
  let at = 4 + headed;
  for (const { name, vertices: n, indices, scale } of JSON.parse(new TextDecoder().decode(bytes.subarray(4, at))) as Entry[]) {
    const m: PlantMesh = { positions: new Float32Array(3 * indices), normals: new Float32Array(3 * indices), colours: new Float32Array(3 * indices), bark: new Float32Array(indices), uvs: new Float32Array(2 * indices), triangles: indices / 3 };
    for (let k = 0; k < indices; k++) {
      const v = view.getUint16(at + n * STRIDE + 2 * k, true);
      for (let q = 0; q < 3; q++) {
        m.positions[3 * k + q] = view.getInt16(at + 2 * (3 * v + q), true) / 32767 * scale;
        m.normals[3 * k + q] = view.getInt8(at + 6 * n + 3 * v + q) / 127;
        m.colours[3 * k + q] = bytes[at + 9 * n + 4 * v + q] / 255 * COLOUR_MAX;
      }
      m.bark[k] = bytes[at + 9 * n + 4 * v + 3] / 255;
      for (let q = 0; q < 2; q++) m.uvs[2 * k + q] = view.getUint16(at + 13 * n + 4 * v + 2 * q, true) / 65535;
    }
    out.set(name, m); at += n * STRIDE + indices * 2;
  }
  return out;
}

export interface PlantPack { meshes: Map<string, PlantMesh>; picture: ImageBitmap }
const file = (root: string, name: string): Promise<Response> => fetch(new URL(`${root}/${FREE_PLANTS_EXTRACT}/${name}`, location.href)).then(r => { if (!r.ok) throw new Error(`${name} ${r.status}`); return r; });
/** A part's one picture. Null (with a warning) when it cannot be read: our own models stay. */
export async function loadPicture(root: string, part: 'trees' | 'fronts'): Promise<ImageBitmap | null> {
  // `colorSpaceConversion`, `premultiplyAlpha`: the leaf's clear edge keeps its green.
  try { return await createImageBitmap(await (await file(root, `${part}.webp`)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
  catch (error) { console.warn(`Free plants (${part}) unavailable; drawing our own.`, error); return null; }
}
/** The plants at the fronts and in the parks: shapes and picture, or null as above. */
export const loadPack = (root: string): Promise<PlantPack | null> => {
  // Layers spell the same folder differently ('../data/…', '/data/…'): by address, or each spelling is a pack and a 4 MB picture of its own.
  const at = typeof location === 'undefined' ? root : new URL(root, location.href).href;
  let p = packs.get(at); if (!p) packs.set(at, p = readPack(root)); return p;
};
/**
 * Read once a page: several layers draw from it, and they live in three separately built bundles, each with its own copy of
 * this module. So what is shared stands on the page itself: else the shapes and the 4 MB picture are there three times.
 */
interface Shared { packs: Map<string, Promise<PlantPack | null>>; textures: WeakMap<PlantPack, any> }
const { packs, textures } = (globalThis as { __canalRecallPlantPacks?: Shared }).__canalRecallPlantPacks ??= { packs: new Map(), textures: new WeakMap() };
async function readPack(root: string): Promise<PlantPack | null> {
  try {
    const [shapes, picture] = await Promise.all([file(root, 'fronts.bin').then(r => r.arrayBuffer()), loadPicture(root, 'fronts')]);
    return picture && { meshes: decodePack(new Uint8Array(shapes)), picture };
  } catch (error) { console.warn('Free plants (fronts) unavailable; drawing our own.', error); return null; }
}

/** The pack's one texture, shared by every layer that draws from it: never dispose it. Plain filtering: a sharper one (anisotropy 4) made far leaves flash (`calmFar`). */
export function packTexture(THREE: any, pack: PlantPack): any {
  let t = textures.get(pack);
  if (!t) textures.set(pack, t = Object.assign(new THREE.Texture(pack.picture), { flipY: false, anisotropy: 1, colorSpace: THREE.SRGBColorSpace, needsUpdate: true }));
  return t;
}

/** Both sides of a leaf are lit as the crown it hangs in: three.js turns a back face's normal round, which blackens half the leaves. */
export const KEEP_NORMAL = (chunk: string): string => chunk.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0');

/**
 * The photographed leaves have fine light and dark in them. On a plant a few pixels big that detail falls between the
 * pixels, and beds 10 to 40 m away flashed while riding (26 Dec 2026, the OLVG junction). So where a leaf is drawn
 * small, its colour goes half way to a coarser level of the picture: not at all below 2 texels a pixel, in full from 8
 * on. Its outline is always read at the normal level: a coarser one closes the gaps, and bushes became cabbages.
 */
export const FAR_CALM = { from: 1, full: 3, levels: 2, share: 0.5 } as const;
const CALM_MAP = /* glsl */ `
#ifdef USE_MAP
  vec2 leafTexels = vec2(textureSize(map, 0)), leafX = dFdx(vMapUv) * leafTexels, leafY = dFdy(vMapUv) * leafTexels;
  float leafLevel = 0.5 * log2(max(max(dot(leafX, leafX), dot(leafY, leafY)), 1e-6));
  vec4 leafTexel = texture2D(map, vMapUv);
  vec3 leafCalm = texture2D(map, vMapUv, ${FAR_CALM.levels.toFixed(1)}).rgb;
  float leafShare = ${FAR_CALM.share} * clamp((leafLevel - ${FAR_CALM.from.toFixed(1)}) / ${(FAR_CALM.full - FAR_CALM.from).toFixed(1)}, 0.0, 1.0);
  diffuseColor *= vec4(mix(leafTexel.rgb, leafCalm, leafShare), leafTexel.a);
#endif`;
/** The fragment shader of a material that draws from the pack's picture, calm at a distance. */
export const calmFar = (fragmentShader: string): string => fragmentShader.replace('#include <map_fragment>', CALM_MAP);
