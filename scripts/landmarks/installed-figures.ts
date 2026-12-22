/**
 * Installed statue reconstructions (scripts/sculptures/rebuild.ts --steps=install, after the user picked the comparison
 * sheet): the landmark's kit builder still runs and keeps its plinth, pier and architecture; the kit figure triangles inside each
 * recorded cut are dropped and the TRELLIS.2/TripoSR figure is added in the kit's own material (bronze/stone, no photo colour),
 * so the GLB keeps the landmark id, placement, material overrides, slots and LOD path. Provenance (photos, authors, licences,
 * sculptor) is in scripts/sculptures/rebuild-sources/<id>.json.
 */
import fs from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import * as T from 'three';
import {keptTriangles, type Box, type V3} from '../../src/canalRecall/sculptures/kitParts.js';
import {inWallCut, type WallCut} from '../../src/canalRecall/sculptures/wallRelief.js';

/**
 * `wallCut` (round 2, 2026-11-22): a wall relief's cut is an oriented box on its wall (wallRelief.ts), since landmark walls are
 * rarely axis-aligned; kit triangles of `cutMaterials` whose centroid is inside it are dropped as well. Records without it
 * build exactly as before. A relief's GLB is already in the landmark frame (`at` [0, 0, 0]).
 * `scale`: uniform scale of the figure about its base, for one reconstructed at the wrong size; absent = 1.
 */
export interface InstalledFigure { name: string; glb: string; at: V3; scale?: number; cut: Box; cutMaterials: string[]; material: string; route?: string; wallCut?: WallCut | WallCut[] }
export interface InstalledRecord { id: string; provenance: string; figures: InstalledFigure[] }

const recordPath = (id: string) => `scripts/sculptures/installed/${id}.json`;

export function installedRecord(id: string): InstalledRecord | null {
  return fs.existsSync(recordPath(id)) ? JSON.parse(fs.readFileSync(recordPath(id), 'utf8')) as InstalledRecord : null;
}

interface BuilderPart { g: T.BufferGeometry; c: string; hex?: string; unlit?: boolean }

/** Cut the kit figures out of the builder parts and add the installed figures; no-op (null) when the landmark has no record. */
export async function applyInstalledFigures(id: string, parts: BuilderPart[]): Promise<{dropped: number; added: number} | null> {
  const rec = installedRecord(id);
  if (!rec) return null;
  const cuts = rec.figures.map(f => ({box: f.cut, materials: f.cutMaterials}));
  let dropped = 0;
  for (let i = parts.length - 1; i >= 0; i--) {
    const part = parts[i];
    if (part.hex) continue; // decals and lettering are never a figure
    const g = part.g.index ? part.g.toNonIndexed() : part.g;
    const pos = g.getAttribute('position').array;
    let keep = keptTriangles(pos, part.c, cuts);
    for (const f of rec.figures) {
      if (!f.wallCut || !(f.cutMaterials.length === 0 || f.cutMaterials.some(m => part.c.includes(m)))) continue;
      const wcs = Array.isArray(f.wallCut) ? f.wallCut : [f.wallCut];
      keep = keep.filter(t => { const c = [0, 1, 2].map(k => (pos[t * 9 + k] + pos[t * 9 + 3 + k] + pos[t * 9 + 6 + k]) / 3) as V3; return !wcs.some(wc => inWallCut(c, wc)); });
    }
    const total = pos.length / 9;
    if (keep.length === total) continue;
    dropped += total - keep.length;
    if (!keep.length) { parts.splice(i, 1); continue; }
    const ng = new T.BufferGeometry();
    for (const name of Object.keys(g.attributes)) {
      const a = g.getAttribute(name), arr = new Float32Array(keep.length * 3 * a.itemSize);
      keep.forEach((t, j) => { for (let k = 0; k < 3 * a.itemSize; k++) arr[j * 3 * a.itemSize + k] = a.array[t * 3 * a.itemSize + k]; });
      ng.setAttribute(name, new T.BufferAttribute(arr, a.itemSize));
    }
    part.g = ng;
  }
  let added = 0;
  const io = new NodeIO();
  for (const f of rec.figures) {
    const doc = await io.read(f.glb);
    for (const node of doc.getRoot().listNodes()) {
      const mesh = node.getMesh(); if (!mesh) continue;
      const m = new T.Matrix4().fromArray(node.getWorldMatrix());
      for (const p of mesh.listPrimitives()) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(Float32Array.from(p.getAttribute('POSITION')!.getArray()!), 3));
        const idx = p.getIndices();
        if (idx) g.setIndex(Array.from(idx.getArray()!));
        g.applyMatrix4(m);
        if (f.scale) g.scale(f.scale, f.scale, f.scale);
        g.translate(f.at[0], f.at[1], f.at[2]);
        g.computeVertexNormals(); // smooth shading across the reconstructed surface
        added += (idx ? idx.getCount() : g.getAttribute('position').count) / 3;
        parts.push({g, c: f.material});
      }
    }
  }
  return {dropped, added};
}
