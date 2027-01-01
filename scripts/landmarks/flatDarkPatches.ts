/** What the finder needs of a mesh: a loaded GLB fits, and so do an export's own parts. */
export type PatchScene = {
  primitives: ReadonlyArray<{positions: ArrayLike<number>; indices: ArrayLike<number>; material: number}>;
  materials: ReadonlyArray<{name: string; baseColor: readonly number[]; baseColorTexture?: unknown; unlit?: boolean; extras?: Record<string, unknown>}>;
};

/**
 * Black doorways and black basement windows (David, 25 December 2026: "something looks wrong with this door", "also black
 * windows at the bottom of both?"). Builders gave an opening a `dark` back and stopped there; from the bike that is a hole
 * in the wall. This finds each upright, near-black, untextured patch at street level that has nothing on it: no panels, no
 * bars, no glass. Painted plinths and portals (slot `paint`) are walls, not doors, and are left out. One line across it (a door with a single rail) still counts.
 */
export type FlatDark = {kind: 'door' | 'basement'; x: number; y: number; z: number; w: number; h: number; bearing: number; /** outward, in the model's ground plane */ n: [number, number]};
type V3 = [number, number, number];
type Tri = {p: [V3, V3, V3]; n: V3; dark: boolean; /** black to the eye, whatever its slot */ black: boolean};

const CELL = 0.06, TOP = 8;
/** Linear luminance under which a face reads as black in the game's light (#3a2f2a is 0.03, #46524d is 0.08). */
export const DARK_LUMINANCE = 0.045;
/** Share of a patch's inside that detail has to cover before it reads as a door or a barred window. */
export const DETAIL_SHARE = 0.12;

function triangles(scene: PatchScene, paint: boolean): Tri[] {
  const out: Tri[] = [];
  for (const g of scene.primitives) {
    const m = scene.materials[g.material], c = m?.baseColor ?? [1, 1, 1, 1], slot = String(m?.extras?.materialSlot ?? '');
    const black = !m || 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] < DARK_LUMINANCE;
    const dark = !!m && !m.baseColorTexture && !m.unlit && c[3] > 0.9 && slot !== 'glass' && !/glass/i.test(m.name) && (paint || slot !== 'paint' && slot !== 'brick') && black;
    const P = (i: number): V3 => [g.positions[3 * i], g.positions[3 * i + 1], g.positions[3 * i + 2]];
    for (let i = 0; i < g.indices.length; i += 3) {
      const a = P(g.indices[i]), b = P(g.indices[i + 1]), d = P(g.indices[i + 2]);
      if (Math.min(a[1], b[1], d[1]) > TOP) continue;
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      const n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
      if (l < 1e-6) continue;
      out.push({p: [a, b, d], n: [n[0] / l, n[1] / l, n[2] / l], dark, black});
    }
  }
  return out;
}

/** Cells of a grid (t along the wall, y up) whose centre lies in the triangle. */
function fill(t: Tri, tx: number, tz: number, t0: number, y0: number, nx: number, ny: number, set: (i: number) => void) {
  const q = t.p.map(p => [(p[0] * tx + p[2] * tz - t0) / CELL - 0.5, (p[1] - y0) / CELL - 0.5]);
  const area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]);
  if (Math.abs(area) < 1e-9) return;
  const lo = (k: number) => Math.max(0, Math.ceil(Math.min(q[0][k], q[1][k], q[2][k]))), hi = (k: number, n: number) => Math.min(n - 1, Math.floor(Math.max(q[0][k], q[1][k], q[2][k])));
  for (let j = lo(1), je = hi(1, ny); j <= je; j++) for (let i = lo(0), ie = hi(0, nx); i <= ie; i++) {
    let inside = true;
    for (let k = 0; k < 3 && inside; k++) { const a = q[k], b = q[(k + 1) % 3]; inside = ((b[0] - a[0]) * (j - a[1]) - (b[1] - a[1]) * (i - a[0])) * Math.sign(area) >= -1e-6; }
    if (inside) set(j * nx + i);
  }
}

/** Upright faces a line from the patch's middle crosses on its way out. */
function walls(all: Tri[], p: FlatDark): number {
  const [nx, nz] = p.n, y = p.y + p.h / 2, ox = p.x + nx * 0.7, oz = p.z + nz * 0.7;
  let n = 0;
  for (const t of all) {
    const c = t.n[0] * nx + t.n[2] * nz;
    if (Math.abs(c) < 0.05) continue;
    const [a, b, d] = t.p, k = ((a[0] - ox) * t.n[0] + (a[1] - y) * t.n[1] + (a[2] - oz) * t.n[2]) / c;
    if (k < 0) continue;
    const q: V3 = [ox + nx * k, y, oz + nz * k], side = (u: V3, v: V3) => (v[0] - u[0]) * ((q[1] - u[1]) * t.n[2] - (q[2] - u[2]) * t.n[1]) + (v[1] - u[1]) * ((q[2] - u[2]) * t.n[0] - (q[0] - u[0]) * t.n[2]) + (v[2] - u[2]) * ((q[0] - u[0]) * t.n[1] - (q[1] - u[1]) * t.n[0]);
    const s = [side(a, b), side(b, d), side(d, a)];
    if (s.every(v => v >= 0) || s.every(v => v <= 0)) n++;
  }
  return n;
}

/** `paint: true` also reads dark paint, for a model whose patches were looked at one by one. `exact` measures what stands in front cell by cell: on a curved front the next wall, metres long and slightly turned, else counts as detail on a window it ends beside. */
export function flatDarkPatches(scene: PatchScene, paint = false, exact = false): FlatDark[] {
  const all = triangles(scene, paint), planes = new Map<string, Tri[]>();
  for (const t of all) {
    if (!t.dark || Math.abs(t.n[1]) > 0.05) continue;
    const a = Math.round(Math.atan2(t.n[2], t.n[0]) * 90 / Math.PI), o = Math.round((t.p[0][0] * t.n[0] + t.p[0][2] * t.n[2]) / 0.04), key = `${a}/${o}`;
    const list = planes.get(key); if (list) list.push(t); else planes.set(key, [t]);
  }
  const out: FlatDark[] = [];
  for (const tris of planes.values()) {
    const n = tris[0].n, l = Math.hypot(n[0], n[2]), nx = n[0] / l, nz = n[2] / l, tx = -nz, tz = nx;
    const off = tris[0].p[0][0] * nx + tris[0].p[0][2] * nz;
    let t0 = Infinity, t1 = -Infinity;
    for (const t of tris) for (const p of t.p) { const s = p[0] * tx + p[2] * tz; if (s < t0) t0 = s; if (s > t1) t1 = s; }
    const y0 = 0, W = Math.ceil((t1 - t0) / CELL) + 1, H = Math.ceil(TOP / CELL);
    if (W < 5 || W * H > 4e6) continue;
    const base = new Uint8Array(W * H), depth = new Float32Array(W * H), front = new Uint8Array(W * H), hidden = new Uint8Array(W * H), face = new Int32Array(W * H);
    const offset = (t: Tri) => t.p.map(p => p[0] * nx + p[2] * nz - off);
    for (const [k, t] of tris.entries()) { const d = Math.max(...offset(t)); fill(t, tx, tz, t0, y0, W, H, i => { depth[i] = base[i] ? Math.max(depth[i], d) : d; base[i] = 1; face[i] = k; }); }
    let filled = 0; for (const v of base) filled += v;
    if (filled * CELL * CELL < 0.12) continue;
    // Offsets count from the group's first face. In a long row whose fronts turn half a degree, a leaf 20 m along then lies 17 cm "behind" and
    // was missed, whatever was drawn on it. Such a piece is measured from the patch it stands on, and counts only when it is not black itself.
    let back = Infinity, fore = -Infinity; for (const [i, on] of base.entries()) if (on) { back = Math.min(back, depth[i]); fore = Math.max(fore, depth[i]); }
    // what stands in front: up to 0.6 m off it is detail or a wall over the opening; up to 3 m off, facing either way, it hides the patch
    for (const t of all) {
      if (Math.abs(t.n[0] * nx + t.n[2] * nz) < 0.2) continue;
      const d = offset(t), far = Math.max(...d), near = Math.min(...d);
      const usual = far >= -0.03 && near <= 3;
      if (!usual && (t.black || far < back || near > fore + 0.6)) continue;
      const s = t.p.map(p => p[0] * tx + p[2] * tz);
      if (Math.max(...s) < t0 || Math.min(...s) > t1) continue;
      const facing = t.n[0] * nx + t.n[2] * nz > 0;
      const nn = t.n[0] * nx + t.n[2] * nz, nt = t.n[0] * tx + t.n[2] * tz, at = t.p[0][0] * t.n[0] + t.p[0][1] * t.n[1] + t.p[0][2] * t.n[2];
      const here = (i: number) => (at - nt * (t0 + (i % W + 0.5) * CELL) - t.n[1] * (y0 + (Math.floor(i / W) + 0.5) * CELL)) / nn - off;
      fill(t, tx, tz, t0, y0, W, H, i => { if ((exact ? here(i) : far) < depth[i] + 0.008) return; if (facing && (usual && near < 0.6 || !t.black && near < depth[i] + 0.6)) front[i] = 1; else if (usual) hidden[i] = 1; });
    }
    // connected pieces of the patch, detail included, so a rail does not cut a door in two
    const seen = new Uint8Array(W * H);
    for (let start = 0; start < base.length; start++) {
      if (!base[start] || seen[start]) continue;
      const cells = [start]; seen[start] = 1;
      let i0 = W, i1 = 0, j0 = H, j1 = 0;
      for (let c = 0; c < cells.length; c++) {
        const i = cells[c] % W, j = (cells[c] - i) / W;
        i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j);
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj, k = b * W + a; if (a >= 0 && a < W && b >= 0 && b < H && base[k] && !seen[k]) { seen[k] = 1; cells.push(k); } }
      }
      const w = (i1 - i0 + 1) * CELL, h = (j1 - j0 + 1) * CELL, y = j0 * CELL, mi = Math.max(1, Math.round((i1 - i0) * 0.12)), mj = Math.max(1, Math.round((j1 - j0) * 0.08));
      if (cells.length * CELL * CELL < 0.6 * w * h) continue;
      const kind = y < 2.2 && h >= 1.7 && h <= 5.2 && w >= 0.6 && w <= 6 ? 'door' : y < 1.4 && y + h < 2.4 && h >= 0.3 && h < 1.7 && w >= 0.3 && w <= 3 ? 'basement' : null;
      if (!kind) continue;
      let inside = 0, covered = 0, shut = 0;
      for (const c of cells) { const i = c % W, j = (c - i) / W; if (i < i0 + mi || i > i1 - mi || j < j0 + mj || j > j1 - mj) continue; inside++; covered += front[c]; shut += hidden[c]; }
      if (!inside || shut / inside > 0.6 || covered / inside >= DETAIL_SHARE) continue;
      const s = t0 + (i0 + i1 + 1) / 2 * CELL;
      // the patch's own face says where it is and which way it looks: the group may hold walls a degree or a few cm apart
      const own = tris[face[cells[cells.length >> 1]]], ol = Math.hypot(own.n[0], own.n[2]), mx = own.n[0] / ol, mz = own.n[2] / ol;
      const step = (s - own.p[0][0] * tx - own.p[0][2] * tz) / (-mz * tx + mx * tz), x = own.p[0][0] - mz * step, z = own.p[0][2] + mx * step;
      const found: FlatDark = {kind, x: +x.toFixed(3), y: +y.toFixed(2), z: +z.toFixed(3), w: +w.toFixed(2), h: +h.toFixed(2), bearing: Math.round((Math.atan2(mx, -mz) * 180 / Math.PI + 360) % 360), n: [mx, mz]};
      // the inner face of a door plate looks into the building: nothing behind it, walls in front
      if (walls(all, {...found, n: [-mx, -mz]}) === 0 && walls(all, found) > 0) continue;
      // the two faces of one thin plate: keep the one that looks out, past fewer walls
      const twin = out.findIndex(o => Math.hypot(o.x - x, o.z - z) < 0.3 && Math.abs(o.y - y) < 0.3);
      if (twin < 0) out.push(found);
      else if (out[twin].n[0] * nx + out[twin].n[1] * nz < -0.9 && walls(all, found) < walls(all, out[twin])) out[twin] = found;
    }
  }
  return out;
}
