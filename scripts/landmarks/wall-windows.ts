/**
 * Windows and doors a street photo shows on a wall the builder left plain (citywide blank-wall pass, 2026-12-22).
 *
 * `scripts/landmarks/<id>-wall-windows.json` lists the walls: where each one stands and faces, and rows of openings as
 * counted on the cited panorama. build-manual-landmarks.ts calls addWallWindows() on the finished parts, just before
 * the export, so a builder of any age takes them without being rewritten. Every opening is set on the surface a ray
 * from the street really hits (a bowed front gets each window turned to its own piece of wall); one that would hang
 * over an edge, bridge a step or land on an opening that is already there is left out and counted. The hole is cut into
 * the wall and the frame and glass stand back in it (cutOpening.ts); a board, an opening stated `proud`, or one the wall
 * cannot be cut for stands on the wall and is counted as `onWall` (with `setInOnly` the last kind is left out).
 */
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import {rowPitch, seatOpenings, type WallRow, type WindowWall} from '../../src/canalRecall/landmarks/wallOpenings';
import {cutOpening, splitAtPoints, type CutFace, type P3} from '../../src/canalRecall/landmarks/cutOpening';
import {FOOT} from '../../src/canalRecall/landmarks/modelFoot';
import {placementFor, type SignatureModelSpec} from '../../src/canalRecall/landmarks/signaturePlacement';

export type WallWindowsFile = {
  /** Leave out an opening the wall cannot be cut for, instead of standing it on the wall as a sticker (boards and `proud` ones stay). */
  setInOnly?: boolean;
  walls: WindowWall[];
};
export type Part<C extends string> = {g: T.BufferGeometry; c: C; hex?: string; unlit?: boolean; label?: boolean};

export const wallWindowsFile = (root: string, id: string) => path.join(root, 'scripts/landmarks', `${id}-wall-windows.json`);

/** How far an opening set into its wall stands back from where it would stand on it (m): the glass ends 0.12 m behind the wall face. */
const SET_BACK_M = 0.21, REVEAL_M = 0.2;
/** Wall left under a door: its step. */
const STEP_M = 0.06;
/** Colours of openings, never cut: the hole would run into another window (as wallOpenings.ts). */
const OPENING = /^(glass|dark|door|frame|greyframe)/;
/** The frame of an opening: how far it reaches past the glass, and below it. Windows close together share out the wall between them. */
const frameOf = (row: WallRow, pitch: number) => { const b = Math.max(0.03, Math.min(0.12, row.w * 0.12, (pitch - row.w) / 2 - 0.03)); return {b, foot: row.sill < 0.2 ? 0 : b}; };
/** The outline of an opening's frame, counter-clockwise as seen from the street: the hole its wall needs. */
function outlineOf(row: WallRow, pitch: number): [number, number][] {
  const {b, foot: under} = frameOf(row, pitch), hw = row.w / 2 + b, top = row.h + b, foot = under || -STEP_M; // a door keeps a step of wall at the pavement
  if (row.kind === 'round') return Array.from({length: 16}, (_, i): [number, number] => [Math.sin(2 * Math.PI * i / 16) * hw, row.h / 2 - Math.cos(2 * Math.PI * i / 16) * hw]);
  if (row.kind === 'arch') return [[-hw, -foot], [hw, -foot], ...Array.from({length: 7}, (_, i): [number, number] => [Math.cos(Math.PI * i / 6) * hw, top - hw + Math.sin(Math.PI * i / 6) * hw])];
  return [[-hw, -foot], [hw, -foot], [hw, top], [-hw, top]];
}

/** How far a stated brick surround stands out of the wall (m): past the glass (0.09) and its bars (0.13). */
const SURROUND_OUT_M = 0.16;

/** One opening in its own frame: x along the wall, y up from the sill, z out of the wall; 0 is the wall surface. */
export function openingParts<C extends string>(row: WallRow, frame: C, pane: C, door: C, pitch = Infinity, cut = false): {g: T.BufferGeometry; c: C; /** Stays on the wall when the opening is set in. */ onWall?: true}[] {
  const {w, h} = row, kind = row.kind ?? 'window', out: {g: T.BufferGeometry; c: C; onWall?: true}[] = [], {b, foot} = frameOf(row, pitch); // a door's frame stops at the pavement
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
    if (kind !== 'band' && h > 1.3) box(0, Math.min(top, h * (kind === 'shop' ? 0.78 : 0.66)), w, 0.09, 0.06, 0.13, frame);
  }
  if (row.surround && kind !== 'arch' && kind !== 'round') {
    // round the glass, or round the hole the frame stands in
    const q = row.surround.w, c = row.surround.c as C, e = cut ? b : 0, low = kind === 'door' || row.sill < 0.2, foot = low ? 0 : e, below = low ? 0 : q, from = out.length;
    for (const side of [-1, 1]) box(side * (w / 2 + e + q / 2), -foot - below, q, h + foot + below + e + q, -0.05, SURROUND_OUT_M, c);
    box(0, h + e, w + 2 * e, q, -0.05, SURROUND_OUT_M, c);
    if (below) box(0, -foot - below, w + 2 * e, below, -0.05, SURROUND_OUT_M, c);
    for (const p of out.slice(from)) p.onWall = true;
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

/** Adds a model's photo-read openings to its parts; null when it has none. `cut` false: all of them on the wall, for a far stand-in. */
export function addWallWindows<C extends string>(root: string, spec: SignatureModelSpec, parts: Part<C>[], cut = true): {placed: number; /** Left standing on the wall, by reason. */ onWall: Record<string, number>; skipped: Record<string, number>; at: {wall: number; row: number; nth: number; centre: number[]}[]} | null {
  const file = wallWindowsFile(root, spec.id);
  if (!fs.existsSync(file)) return null;
  const {walls, setInOnly} = JSON.parse(fs.readFileSync(file, 'utf8')) as WallWindowsFile;
  const {tris, colours, toLocal, anchor, k, c} = modelFrame(spec, parts);
  const {seats, skipped} = seatOpenings(walls, tris, colours, {toLocal, anchor, k, c});
  const onWall: Record<string, number> = {}, stands: typeof seats = [];
  // The game runs such a model's floor-level vertices down into the ground (modelFoot.ts). A hole leaves corners halfway along the edges of triangles
  // beside it, and an edge with one end going down opens there: those triangles take the same corners.
  let lowest = Infinity; for (let i = 1; i < tris.length; i += 3) if (tris[i] < lowest) lowest = tris[i];
  const sinks = cut && lowest >= -FOOT.ownFootM && lowest <= FOOT.floorM;
  for (const s of seats) {
    const wall = walls[s.wall], row = wall.rows[s.row], pitch = rowPitch(row, wall.width), why = row.kind === 'board' ? 'board' : !cut ? 'far stand-in' : row.proud ? 'stated proud' : cutInto(parts, s.matrix, s.flip, row, pitch, wall.base), inWall = why === '';
    if (setInOnly && !inWall && !['board', 'far stand-in', 'stated proud'].includes(why)) { skipped[why] = (skipped[why] ?? 0) + 1; continue; }
    stands.push(s);
    if (!inWall) onWall[why] = (onWall[why] ?? 0) + 1;
    for (const p of openingParts(row, (wall.frame ?? 'white') as C, (row.fill ?? wall.pane ?? 'glass') as C, (row.fill ?? 'dark') as C, pitch, inWall)) {
      if (inWall && !p.onWall) p.g.translate(0, 0, -SET_BACK_M);
      p.g.applyMatrix4(s.matrix);
      if (s.flip) flipWinding(p.g);
      p.g.computeVertexNormals(); p.g.deleteAttribute('uv');
      parts.push({g: p.g, c: p.c});
    }
  }
  if (sinks && stands.length) closeAtFoot(parts.filter(p => !p.label));
  return {placed: stands.length, onWall, skipped, at: stands.map(({wall, row, nth, centre}) => ({wall, row, nth, centre}))};
}

/** Gives every triangle that stands in the foot the corners other triangles have along its edges, so no edge opens when its lower end goes down. */
function closeAtFoot<C extends string>(parts: Part<C>[]): void {
  const sinking = (y: number) => y <= FOOT.floorM, seen = new Map<string, P3>();
  for (const part of parts) {
    if (part.g.index) part.g = part.g.toNonIndexed();
    const a = part.g.getAttribute('position').array as ArrayLike<number>;
    for (let i = 0; i < a.length; i += 3) if (a[i + 1] < 12) seen.set(`${Math.round(a[i] * 1e3)},${Math.round(a[i + 1] * 1e3)},${Math.round(a[i + 2] * 1e3)}`, [a[i], a[i + 1], a[i + 2]]);
  }
  const points = [...seen.values()];
  for (const part of parts) {
    const names = Object.keys(part.g.attributes), sizes = names.map(n => part.g.getAttribute(n).itemSize), at = sizes.slice(0, names.indexOf('position')).reduce((x, y) => x + y, 0), count = part.g.getAttribute('position').count;
    const corner = (i: number) => names.flatMap((n, k) => Array.from({length: sizes[k]}, (_, j) => part.g.getAttribute(n).array[i * sizes[k] + j])), out: number[][] = [];
    let hit = false;
    for (let i = 0; i < count; i += 3) {
      const tri = [corner(i), corner(i + 1), corner(i + 2)], ys = tri.map(c => c[at + 1]);
      if (!ys.some(sinking) || ys.every(sinking)) { out.push(...tri); continue; }
      const lo = [0, 1, 2].map(k => Math.min(...tri.map(c => c[at + k])) - 0.01), hi = [0, 1, 2].map(k => Math.max(...tri.map(c => c[at + k])) + 0.01);
      const pieces = splitAtPoints(tri, at, points.filter(p => p.every((v, k) => v > lo[k] && v < hi[k])), (a, b) => sinking(a[at + 1]) !== sinking(b[at + 1]));
      if (pieces.length > 1) hit = true;
      out.push(...pieces.flat());
    }
    if (!hit) continue;
    const g = new T.BufferGeometry();
    let from = 0;
    names.forEach((n, k) => { const f = from; from += sizes[k]; g.setAttribute(n, new T.Float32BufferAttribute(out.flatMap(c => c.slice(f, f + sizes[k])), sizes[k])); });
    part.g = g;
  }
}

const flipWinding = (g: T.BufferGeometry) => { const a = g.getAttribute('position').array as Float32Array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } };

/** Cuts one opening's hole through the wall parts it stands on and lines it; '' when done, else why the wall cannot take it (nothing changed). */
function cutInto<C extends string>(parts: Part<C>[], matrix: T.Matrix4, flip: boolean, row: WallRow, pitch: number, base?: string): string {
  const back = matrix.clone().invert(), e = back.elements, outline = outlineOf(row, pitch), R = Math.max(row.w, row.h) + 1.5, faces: CutFace[] = [], owner: {part: Part<C>; t: number}[] = [];
  for (const part of parts) {
    if (part.label) continue;
    if (part.g.index) part.g = part.g.toNonIndexed();
    const a = part.g.getAttribute('position').array as ArrayLike<number>;
    for (let t = 0; t < a.length / 9; t++) {
      const tri: P3[] = [];
      for (let v = 0; v < 3; v++) { const x = a[t * 9 + v * 3], y = a[t * 9 + v * 3 + 1], z = a[t * 9 + v * 3 + 2]; tri.push([e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]); }
      if ([0, 1, 2].some(k => tri.every(p => p[k] > R) || tri.every(p => p[k] < -R))) continue;
      if (flip) tri.reverse(); // a mirrored frame turns every face round: read it as the street sees it
      faces.push({id: owner.length, tri: tri as CutFace['tri'], opening: !!part.hex || (part.c !== base && OPENING.test(part.c))});
      owner.push({part, t});
    }
  }
  const r = cutOpening(faces, outline, -REVEAL_M);
  if (typeof r === 'string') return r;
  const add = new Map<Part<C>, number[]>(), drop = new Map<Part<C>, Set<number>>(), v = new T.Vector3();
  const put = (part: Part<C>, p: P3[]) => { const l = add.get(part) ?? []; if (flip) p = [...p].reverse(); for (let i = 2; i < p.length; i++) for (const q of [p[0], p[i - 1], p[i]]) { v.set(...q).applyMatrix4(matrix); l.push(v.x, v.y, v.z); } add.set(part, l); };
  for (const {id, pieces} of r.cut) { const {part, t} = owner[id]; (drop.get(part) ?? drop.set(part, new Set()).get(part)!).add(t); for (const p of pieces) put(part, p); }
  for (const q of r.reveal) put(owner[r.wall].part, q);
  for (const [part, gone] of drop) {
    const g = new T.BufferGeometry();
    for (const [name, attr] of Object.entries(part.g.attributes)) {
      const n = attr.itemSize * 3, kept: number[] = [];
      for (let t = 0; t < attr.count / 3; t++) if (!gone.has(t)) for (let i = 0; i < n; i++) kept.push(attr.array[t * n + i]);
      g.setAttribute(name, new T.Float32BufferAttribute(kept, attr.itemSize));
    }
    part.g = g;
  }
  for (const [part, list] of add) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list, 3)); g.computeVertexNormals();
    parts.push({...part, g});
  }
  return '';
}
