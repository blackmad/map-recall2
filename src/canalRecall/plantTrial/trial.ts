/**
 * The trial of free plant models (2026-12-25), off unless asked: `?plantTrial=1`, or `=trees` / `=fronts` for one half.
 * Trees grown by EZ-Tree (MIT, Daniel Greenheck) and plants from Quaternius' Stylized Nature MegaKit (CC0) take the
 * place of our own models at the same spots and sizes. Off, nothing is fetched. scripts/plant-trial/ writes the extract.
 * Pure but for `loadPack`, which fetches.
 */
export const PLANT_TRIAL_EXTRACT = 'plant-trial-v1';
export type TrialPart = 'trees' | 'fronts';
export function plantTrialOn(part: TrialPart, search?: string, g: any = globalThis): boolean {
  let v: string | null = null;
  try { v = new URLSearchParams(search ?? g.location?.search ?? '').get('plantTrial'); } catch { /* no page */ }
  return v === '1' || v === part;
}

/** Triangles with three corners each; `bark` 1: the vertex colour is the thing's own, else it multiplies the tint. */
export interface TrialMesh { positions: Float32Array; normals: Float32Array; colours: Float32Array; bark: Float32Array; uvs: Float32Array; triangles: number }
/** As stored: corners shared between triangles. */
export interface IndexedMesh { positions: number[]; normals: number[]; colours: number[]; bark: number[]; uvs: number[]; index: number[] }
interface Entry { name: string; vertices: number; indices: number; scale: number }

/** Vertex colours run to this, so a sunlit leaf can be lighter than its tint. */
const COLOUR_MAX = 2;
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

export function decodePack(bytes: Uint8Array): Map<string, TrialMesh> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), headed = view.getUint32(0, true), out = new Map<string, TrialMesh>();
  let at = 4 + headed;
  for (const { name, vertices: n, indices, scale } of JSON.parse(new TextDecoder().decode(bytes.subarray(4, at))) as Entry[]) {
    const m: TrialMesh = { positions: new Float32Array(3 * indices), normals: new Float32Array(3 * indices), colours: new Float32Array(3 * indices), bark: new Float32Array(indices), uvs: new Float32Array(2 * indices), triangles: indices / 3 };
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

export interface TrialPack { meshes: Map<string, TrialMesh>; picture: ImageBitmap }
/** `trees` or `fronts` of the extract: its shapes and its one picture. Null (with a warning) when it cannot be read: our own models stay. */
export async function loadPack(root: string, part: TrialPart): Promise<TrialPack | null> {
  try {
    const at = (file: string) => fetch(new URL(`${root}/${PLANT_TRIAL_EXTRACT}/${file}`, location.href)).then(r => { if (!r.ok) throw new Error(`${file} ${r.status}`); return r; });
    const [shapes, image] = await Promise.all([at(`${part}.bin`).then(r => r.arrayBuffer()), at(`${part}.webp`).then(r => r.blob())]);
    // `colorSpaceConversion`, `premultiplyAlpha`: the leaf's clear edge keeps its green.
    return { meshes: decodePack(new Uint8Array(shapes)), picture: await createImageBitmap(image, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) };
  } catch (error) { console.warn('Plant trial unavailable.', error); return null; }
}

/** Both sides of a leaf are lit as the crown it hangs in: three.js turns a back face's normal round, which blackens half the leaves. */
export const KEEP_NORMAL = (chunk: string): string => chunk.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0');
