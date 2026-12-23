/**
 * Windows and doors a street photo shows on a wall the builder left plain (citywide blank-wall pass, 2026-12-22).
 *
 * `scripts/landmarks/<id>-wall-windows.json` lists the walls: where each one stands and faces, and rows of openings as
 * counted on the cited panorama. build-manual-landmarks.ts calls addWallWindows() on the finished parts, just before
 * the export, so a builder of any age takes them without being rewritten. Every opening is set on the surface a ray
 * from the street really hits (a bowed front gets each window turned to its own piece of wall); one that would hang
 * over an edge, bridge a step or land on an opening that is already there is left out and counted.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import {seatOpenings, type WallRow, type WindowWall} from '../../src/canalRecall/landmarks/wallOpenings';
import {placementFor, type SignatureModelSpec} from '../../src/canalRecall/landmarks/signaturePlacement';

export type WallWindowsFile = {walls: WindowWall[]};
export type Part<C extends string> = {g: T.BufferGeometry; c: C; hex?: string; unlit?: boolean; label?: boolean; /** With `hex`: the word its material is named by, so that it takes that slot (door, frame, stone). */ named?: string};

export const wallWindowsFile = (root: string, id: string) => path.join(root, 'scripts/landmarks', `${id}-wall-windows.json`);

/** How far a stated brick surround stands out of the wall (m): past the glass (0.09) and its bars (0.13). */
const SURROUND_OUT_M = 0.16;

/** One opening in its own frame: x along the wall, y up from the sill, z out of the wall; 0 is the wall surface. */
export function openingParts<C extends string>(row: WallRow, frame: C, pane: C, door: C): {g: T.BufferGeometry; c: C}[] {
  const {w, h} = row, kind = row.kind ?? 'window', out: {g: T.BufferGeometry; c: C}[] = [], b = Math.min(0.12, w * 0.12), foot = row.sill < 0.2 ? 0 : b; // a door's frame stops at the pavement
  const box = (x: number, y: number, bw: number, bh: number, z0: number, z1: number, c: C) => out.push({g: new T.BoxGeometry(bw, bh, z1 - z0).translate(x, y + bh / 2, (z0 + z1) / 2).toNonIndexed(), c});
  const head = (hw: number, hh: number, y: number, z0: number, z1: number, c: C) => {
    const s = new T.Shape(); s.moveTo(-hw, 0); s.lineTo(hw, 0); s.lineTo(hw, hh - hw); s.absarc(0, hh - hw, hw, 0, Math.PI, false); s.lineTo(-hw, 0);
    out.push({g: new T.ExtrudeGeometry(s, {depth: z1 - z0, bevelEnabled: false, curveSegments: 6}).translate(0, y, z0), c});
  };
  if (kind === 'arch') { head(w / 2 + b, h + b + foot, -foot, -0.05, 0.045, frame); head(w / 2, h, 0, 0.02, 0.09, pane); }
  else if (kind === 'round') for (const [r, z0, z1, c] of [[w / 2 + b, -0.05, 0.045, frame], [w / 2, 0.02, 0.09, pane]] as const) out.push({g: new T.CylinderGeometry(r, r, z1 - z0, 16).rotateX(Math.PI / 2).translate(0, h / 2, (z0 + z1) / 2).toNonIndexed(), c});
  else { box(0, -foot, w + 2 * b, h + b + foot, -0.05, 0.045, frame); box(0, 0, w, h, 0.02, 0.09, kind === 'door' ? door : pane); }
  // Bars: one upright per 1.3 m of glass and a cross bar on anything tall enough to have an upper light.
  if (kind !== 'door' && kind !== 'round') {
    const n = Math.max(1, Math.round(w / (kind === 'shop' ? 2.2 : 1.3))) , top = kind === 'arch' ? h - w / 2 : h;
    for (let i = 1; i < n; i++) box(-w / 2 + w * i / n, 0, 0.09, top, 0.06, 0.13, frame);
    if (kind !== 'band' && h > 1.3) box(0, h * (kind === 'shop' ? 0.78 : 0.66), w, 0.09, 0.06, 0.13, frame);
  }
  if (row.surround && kind !== 'arch' && kind !== 'round') {
    const q = row.surround.w, c = row.surround.c as C, below = kind === 'door' || row.sill < 0.2 ? 0 : q;
    for (const side of [-1, 1]) box(side * (w + q) / 2, -below, q, h + below + q, -0.05, SURROUND_OUT_M, c);
    box(0, h, w, q, -0.05, SURROUND_OUT_M, c);
    if (below) box(0, -below, w, below, -0.05, SURROUND_OUT_M, c);
  }
  return out;
}

/** The finished parts as flat triangles, and the turn from world east/south metres round the anchor into the model's own frame. */
export function modelFrame<C extends string>(spec: SignatureModelSpec, parts: Part<C>[]) {
  const flat = parts.map(p => (p.g.index ? p.g.toNonIndexed() : p.g).getAttribute('position').array as ArrayLike<number>), n = flat.reduce((s, a) => s + a.length, 0);
  const tris = new Float32Array(n), colours: string[] = [], min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let o = 0; flat.forEach((a, i) => { tris.set(a, o); o += a.length; for (let t = 0; t < a.length / 9; t++) colours.push(parts[i].c); });
  for (let i = 0; i < n; i++) { const a = i % 3; if (tris[i] < min[a]) min[a] = tris[i]; if (tris[i] > max[a]) max[a] = tris[i]; }
  // Same frame as blank-walls.ts placedSoup(): world east/up/south metres round the anchor, turned back into the model's.
  let anchor: readonly number[], deg: number, k = 1, c = [0, 0, 0];
  if (spec.surveyed) { if (spec.surveyed.horizontalBasis) throw new Error(`${spec.id}: wall windows need a plain rotation`); anchor = spec.surveyed.anchor; deg = spec.surveyed.northOffsetDegrees ?? 0; }
  else { const p = placementFor(spec, {min: min as never, max: max as never}); anchor = p.anchor; deg = p.modelRotationDegrees - 90; k = p.scale; c = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2]; }
  const r = deg * Math.PI / 180, mir = spec.mirror ? -1 : 1;
  const toLocal = (e: number, s: number): [number, number] => [(Math.cos(r) * e + Math.sin(r) * s) / (k * mir), (-Math.sin(r) * e + Math.cos(r) * s) / k];
  return {tris, colours, toLocal, anchor, k, c};
}

/** Adds a model's photo-read openings to its parts; null when it has none. */
export function addWallWindows<C extends string>(root: string, spec: SignatureModelSpec, parts: Part<C>[]): {placed: number; skipped: Record<string, number>; at: {wall: number; row: number; nth: number; centre: number[]}[]} | null {
  const file = wallWindowsFile(root, spec.id);
  if (!fs.existsSync(file)) return null;
  const {walls} = JSON.parse(fs.readFileSync(file, 'utf8')) as WallWindowsFile;
  const {tris, colours, toLocal, anchor, k, c} = modelFrame(spec, parts);
  const {seats, skipped} = seatOpenings(walls, tris, colours, {toLocal, anchor, k, c});
  for (const s of seats) {
    const wall = walls[s.wall], row = wall.rows[s.row];
    for (const p of openingParts(row, (wall.frame ?? 'white') as C, (row.fill ?? wall.pane ?? 'glass') as C, (row.fill ?? 'dark') as C)) {
      p.g.applyMatrix4(s.matrix);
      if (s.flip) { const a = p.g.getAttribute('position').array as Float32Array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } }
      p.g.computeVertexNormals(); p.g.deleteAttribute('uv');
      parts.push({g: p.g, c: p.c});
    }
  }
  return {placed: seats.length, skipped, at: seats.map(({wall, row, nth, centre}) => ({wall, row, nth, centre}))};
}
