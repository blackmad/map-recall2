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
import {placementFor, type SignatureModelSpec} from '../../src/canalRecall/landmarks/signaturePlacement';

export type WallRow = {
  /** Metres above the model's foot to the bottom of the opening, its height, width, and how many stand in the row. */
  sill: number; h: number; w: number; n: number;
  /** window (default), arch (round head), round (a porthole), door, shop (large panes), band (a strip of panes without a cross bar). */
  kind?: 'window' | 'arch' | 'round' | 'door' | 'shop' | 'band';
  /** Palette name of the leaf or pane when it is not the wall's (a pale garage door). */
  fill?: string;
  /** Repeat the row upwards: this many storeys, this far apart. */
  storeys?: number; storey?: number;
  /** Places the row leaves empty, counted from the bottom left (a stair, a downpipe, a step in the model's wall). */
  omit?: number[];
  /** The part of the wall the row fills, 0-1 from the left as seen from the street (default all of it). */
  from?: number; to?: number;
  /** Metres further out than the wall at its middle: past a plinth, or clear of a panel a few centimetres in front. */
  proud?: number;
};
export type WindowWall = {at: [number, number]; bearing: number; width: number; photo: string; date?: string; note?: string; frame?: string; pane?: string;
  /** Palette name of the wall when the builder painted it in a glazing colour (De Bazel's dark stone foot is `dark`). */
  base?: string; rows: WallRow[]};
export type WallWindowsFile = {walls: WindowWall[]};
type Part<C extends string> = {g: T.BufferGeometry; c: C; hex?: string; unlit?: boolean; label?: boolean};

const OPENING = /^(glass|dark|door|frame|greyframe)/, KY = 110_574, OUT_M = 9, IN_M = 9, UNEVEN_M = 0.1;
const NUDGES = [[0, 0], [0, 0.25], [0, -0.25], [0.35, 0], [-0.35, 0], [0, 0.5], [0, -0.5], [0.7, 0], [-0.7, 0]] as const;
export const wallWindowsFile = (root: string, id: string) => path.join(root, 'scripts/landmarks', `${id}-wall-windows.json`);

type Hit = {d: number; colour: string};
/** Nearest surface along `dir` from `o` among flat triangle data. */
function cast(tris: Float32Array, colours: string[], o: T.Vector3, dir: T.Vector3, far: number): Hit | null {
  let best: Hit | null = null, max = far;
  for (let i = 0, t = 0; i < tris.length; i += 9, t++) {
    const ax = tris[i], ay = tris[i + 1], az = tris[i + 2], e1x = tris[i + 3] - ax, e1y = tris[i + 4] - ay, e1z = tris[i + 5] - az, e2x = tris[i + 6] - ax, e2y = tris[i + 7] - ay, e2z = tris[i + 8] - az;
    const px = dir.y * e2z - dir.z * e2y, py = dir.z * e2x - dir.x * e2z, pz = dir.x * e2y - dir.y * e2x, det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-9) continue;
    const sx = o.x - ax, sy = o.y - ay, sz = o.z - az, u = (sx * px + sy * py + sz * pz) / det;
    if (u < -1e-6 || u > 1 + 1e-6) continue;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dir.x * qx + dir.y * qy + dir.z * qz) / det;
    if (v < -1e-6 || u + v > 1 + 1e-6) continue;
    const d = (e2x * qx + e2y * qy + e2z * qz) / det;
    if (d > 0 && d < max) { max = d; best = {d, colour: colours[t]}; }
  }
  return best;
}

/** Row -> centre positions along the wall (metres from its middle, left negative as seen from the street) and heights. */
export function rowOpenings(row: WallRow, width: number): {u: number; y: number}[] {
  const a = (row.from ?? 0) * width - width / 2, b = (row.to ?? 1) * width - width / 2, out: {u: number; y: number}[] = [];
  for (let s = 0; s < (row.storeys ?? 1); s++) for (let i = 0; i < row.n; i++) out.push({u: a + (b - a) * (i + 0.5) / row.n, y: row.sill + s * (row.storey ?? 3)});
  return out;
}

/** One opening in its own frame: x along the wall, y up from the sill, z out of the wall; 0 is the wall surface. */
function openingParts<C extends string>(row: WallRow, frame: C, pane: C, door: C): {g: T.BufferGeometry; c: C}[] {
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
  return out;
}

/** Adds a model's photo-read openings to its parts; null when it has none. */
export function addWallWindows<C extends string>(root: string, spec: SignatureModelSpec, parts: Part<C>[]): {placed: number; skipped: Record<string, number>; at: {wall: number; row: number; nth: number; centre: number[]}[]} | null {
  const file = wallWindowsFile(root, spec.id);
  if (!fs.existsSync(file)) return null;
  const {walls} = JSON.parse(fs.readFileSync(file, 'utf8')) as WallWindowsFile;
  const flat = parts.map(p => (p.g.index ? p.g.toNonIndexed() : p.g).getAttribute('position').array as ArrayLike<number>), n = flat.reduce((s, a) => s + a.length, 0);
  const tris = new Float32Array(n), colours: string[] = [], min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let o = 0; flat.forEach((a, i) => { tris.set(a, o); o += a.length; for (let t = 0; t < a.length / 9; t++) colours.push(parts[i].c); });
  for (let i = 0; i < n; i++) { const a = i % 3; if (tris[i] < min[a]) min[a] = tris[i]; if (tris[i] > max[a]) max[a] = tris[i]; }
  // Same frame as blank-walls.ts placedSoup(): world east/up/south metres round the anchor, turned back into the model's.
  let anchor: readonly number[], deg: number, k = 1, c = [0, 0, 0];
  if (spec.surveyed) { if (spec.surveyed.horizontalBasis) throw new Error(`${spec.id}: wall windows need a plain rotation`); anchor = spec.surveyed.anchor; deg = spec.surveyed.northOffsetDegrees ?? 0; }
  else { const p = placementFor(spec, {min: min as never, max: max as never}); anchor = p.anchor; deg = p.modelRotationDegrees - 90; k = p.scale; c = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2]; }
  const r = deg * Math.PI / 180, mir = spec.mirror ? -1 : 1, kx = 111_320 * Math.cos(anchor[1] * Math.PI / 180);
  const toLocal = (e: number, s: number): [number, number] => [(Math.cos(r) * e + Math.sin(r) * s) / (k * mir), (-Math.sin(r) * e + Math.cos(r) * s) / k];
  const skipped: Record<string, number> = {}, skip = (why: string) => { skipped[why] = (skipped[why] ?? 0) + 1; };
  let placed = 0;
  const spots: {wall: number; row: number; nth: number; centre: number[]}[] = [];
  for (const wall of walls) {
    const b = wall.bearing * Math.PI / 180, [cx, cz] = toLocal((wall.at[0] - anchor[0]) * kx, (anchor[1] - wall.at[1]) * KY);
    const vec = (e: number, s: number) => { const [x, z] = toLocal(e, s); return new T.Vector3(x, 0, z).normalize(); };
    // out: away from the wall; right: to the right as seen from the street.
    const out = vec(Math.sin(b), -Math.cos(b)), right = vec(-Math.cos(b), -Math.sin(b)), inward = out.clone().negate();
    for (const row of wall.rows) for (const [nth, at] of rowOpenings(row, wall.width).entries()) {
      if (row.omit?.includes(nth)) continue;
      const hw = row.w / 2 + 0.1;
      /** The wall behind an opening placed at (u, y), or why it cannot stand there. */
      const seat = (u: number, y: number): {mid: Hit; slope: number} | string => {
        const probe = (du: number, dy: number) => cast(tris, colours, new T.Vector3(cx + c[0], c[1] + (y + dy) / k, cz + c[2]).addScaledVector(right, (u + du) / k).addScaledVector(out, OUT_M / k), inward, (OUT_M + IN_M) / k);
        const mid = probe(0, row.h / 2), l = probe(-hw, row.h / 2), q = probe(hw, row.h / 2);
        if (!mid || !l || !q) return 'over an edge';
        const slope = (q.d - l.d) / (2 * hw / k), flatAt = (du: number) => mid.d + slope * du / k, ends = [-hw, 0, hw].flatMap(du => [0.02, row.h + 0.1].map(dy => ({du, hit: probe(du, dy)})));
        if (ends.some(e => !e.hit)) return 'over an edge';
        if ([mid, l, q, ...ends.map(e => e.hit!)].some(h => h.colour !== wall.base && OPENING.test(h.colour))) return 'already an opening';
        return Math.abs(slope) > 1.2 || [{du: -hw, hit: l}, {du: hw, hit: q}, ...ends].some(e => Math.abs(e.hit!.d - flatAt(e.du)) > UNEVEN_M / k) ? 'uneven wall' : {mid, slope};
      };
      // A band course or a pilaster in the way: the opening moves aside by up to NUDGES before it is given up.
      let found: {mid: Hit; slope: number} | string = '', u = at.u, y = at.y;
      for (const [du, dy] of NUDGES) { const s = seat(at.u + du, at.y + dy); if (typeof s !== 'string') { found = s; u = at.u + du; y = at.y + dy; break; } found ||= s; }
      if (typeof found === 'string') { skip(found); continue; }
      const {mid, slope} = found;
      const X = right.clone().addScaledVector(inward, slope).normalize(), Z = new T.Vector3().crossVectors(X, new T.Vector3(0, 1, 0)).normalize();
      if (Z.dot(out) < 0) Z.negate();
      const foot = new T.Vector3(cx + c[0], c[1] + y / k, cz + c[2]).addScaledVector(right, u / k).addScaledVector(out, (OUT_M + (row.proud ?? 0)) / k).addScaledVector(inward, mid.d);
      const m = new T.Matrix4().makeBasis(X.multiplyScalar(1 / k), new T.Vector3(0, 1 / k, 0), Z.multiplyScalar(1 / k)).setPosition(foot), flip = m.determinant() < 0;
      for (const p of openingParts(row, (wall.frame ?? 'white') as C, (row.fill ?? wall.pane ?? 'glass') as C, (row.fill ?? 'dark') as C)) {
        p.g.applyMatrix4(m);
        if (flip) { const a = p.g.getAttribute('position').array as Float32Array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } }
        p.g.computeVertexNormals(); p.g.deleteAttribute('uv');
        parts.push({g: p.g, c: p.c});
      }
      placed++;
      spots.push({wall: walls.indexOf(wall), row: wall.rows.indexOf(row), nth, centre: [foot.x, foot.y + row.h / 2 / k, foot.z]});
    }
  }
  return {placed, skipped, at: spots};
}
