/**
 * One closed skin over a reconstructed figure. TRELLIS.2 gives a hollow shell: two layers about a centimetre apart, open in
 * places. Thinned to a few thousand triangles, both layers tear and you look through the statue. Here everything that cannot be
 * reached from outside through a gap wider than `2 * close` counts as inside, and a single surface is laid over it, on the
 * original outer layer wherever there is one.
 */
export interface Mesh { positions: Float32Array; indices: Uint32Array }
export interface SkinOptions {
  /** Grid cell in metres. */
  cell: number;
  /** Half the widest gap that is closed, metres. */
  close: number;
}
export interface SkinResult extends Mesh { volume: number }

/** Signed volume of a closed mesh, m3. */
export function meshVolume({positions: p, indices: t}: Mesh): number {
  let v = 0;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
    v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  return v / 6;
}

function pointTriangleSq(px: number, py: number, pz: number, p: Float32Array, ia: number, ib: number, ic: number): number {
  const ax = p[ia], ay = p[ia + 1], az = p[ia + 2];
  const abx = p[ib] - ax, aby = p[ib + 1] - ay, abz = p[ib + 2] - az, acx = p[ic] - ax, acy = p[ic + 1] - ay, acz = p[ic + 2] - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;
  const at = (v: number, w: number) => (apx - abx * v - acx * w) ** 2 + (apy - aby * v - acy * w) ** 2 + (apz - abz * v - acz * w) ** 2;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return at(0, 0);
  const abab = abx * abx + aby * aby + abz * abz, acac = acx * acx + acy * acy + acz * acz, abac = abx * acx + aby * acy + abz * acz;
  const d3 = d1 - abab, d4 = d2 - abac;
  if (d3 >= 0 && d4 <= d3) return at(1, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  const d5 = d1 - abac, d6 = d2 - acac;
  if (d6 >= 0 && d5 <= d6) return at(0, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return at(1 - w, w); }
  const sum = va + vb + vc;
  return sum === 0 ? at(0, 0) : at(vb / sum, vc / sum);
}

/** Squared distance in cells to the nearest marked cell (Felzenszwalb and Huttenlocher, one pass per axis). */
function squaredDistanceTo(marked: Uint8Array, [nx, ny, nz]: readonly [number, number, number]): Float32Array {
  const FAR = 1e9, out = Float32Array.from(marked, m => (m ? 0 : FAR)), most = Math.max(nx, ny, nz);
  const f = new Float64Array(most), v = new Int32Array(most), z = new Float64Array(most + 1);
  const pass = (start: number, step: number, n: number) => {
    for (let i = 0; i < n; i++) f[i] = out[start + i * step];
    let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      while (s <= z[k]) { k--; s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); }
      v[++k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; out[start + q * step] = (q - v[k]) ** 2 + f[v[k]]; }
  };
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) pass(x + nx * y, nx * ny, nz);
  for (let zi = 0; zi < nz; zi++) for (let x = 0; x < nx; x++) pass(x + nx * ny * zi, nx, ny);
  for (let zi = 0; zi < nz; zi++) for (let y = 0; y < ny; y++) pass(nx * (y + ny * zi), 1, nx);
  return out;
}

interface ShellGrid { size: readonly [number, number, number]; origin: number[]; cell: number; near: Float32Array; far: Float32Array; floor: number }

/** Distances to the shell on a grid with room for a closing of `most` metres: exact within two cells (`near`, squared metres), by grid beyond (`far`, squared cells). */
function shellGrid({positions: p, indices: t}: Mesh, cell: number, most: number): ShellGrid {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p[i]); hi[i % 3] = Math.max(hi[i % 3], p[i]); }
  const reach = 2 * cell, pad = most + 4 * cell, origin = lo.map(v => v - pad);
  const size = hi.map((v, k) => Math.ceil((v + pad - origin[k]) / cell) + 1) as [number, number, number], [nx, ny, nz] = size;
  const near = new Float32Array(nx * ny * nz).fill(reach * reach);
  for (let i = 0; i < t.length; i += 3) {
    const ids = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3];
    const from = [0, 1, 2].map(k => Math.max(0, Math.floor((Math.min(...ids.map(a => p[a + k])) - reach - origin[k]) / cell)));
    const to = [0, 1, 2].map(k => Math.min(size[k] - 1, Math.ceil((Math.max(...ids.map(a => p[a + k])) + reach - origin[k]) / cell)));
    for (let z = from[2]; z <= to[2]; z++) for (let y = from[1]; y <= to[1]; y++) for (let x = from[0]; x <= to[0]; x++) {
      const at = x + nx * (y + ny * z), d = pointTriangleSq(origin[0] + x * cell, origin[1] + y * cell, origin[2] + z * cell, p, ids[0], ids[1], ids[2]);
      if (d < near[at]) near[at] = d;
    }
  }
  // Every triangle passes within 0.87 of a cell (half its diagonal) of a grid point, so these cells hold the shell without a gap.
  const shell = Uint8Array.from(near, d => (d <= (0.87 * cell) ** 2 ? 1 : 0));
  // What it stands on is shut too: a bust or a coat is often open underneath. Only inside the outline of its foot, or the
  // closing would run a skirt from the figure to the floor around it.
  const floor = Math.floor(pad / cell), foot = 3, alongX = new Map<number, [number, number]>(), alongZ = new Map<number, [number, number]>();
  const widen = (m: Map<number, [number, number]>, key: number, v: number) => { const r = m.get(key); m.set(key, r ? [Math.min(r[0], v), Math.max(r[1], v)] : [v, v]); };
  for (let z = 0; z < nz; z++) for (let y = floor; y < floor + foot; y++) for (let x = 0; x < nx; x++) if (shell[x + nx * (y + ny * z)]) { widen(alongX, z, x); widen(alongZ, x, z); }
  for (const [z, [from, to]] of alongX) for (let x = from; x <= to; x++) {
    const across = alongZ.get(x);
    if (across && z >= across[0] && z <= across[1]) shell[x + nx * (floor - 1 + ny * z)] = 1;
  }
  return {size, origin, cell, near, far: squaredDistanceTo(shell, size), floor};
}

export function solidSkin(mesh: Mesh, {cell, close}: SkinOptions): SkinResult {
  return closedSkin(shellGrid(mesh, cell, close), close);
}

/** Half the thickness of an unsealed part, in cells. */
const WALL = 0.6;

function closedSkin({size, origin, cell, near, far, floor}: ShellGrid, close: number): SkinResult {
  const [nx, ny, nz] = size, total = near.length, edge = (close / cell) ** 2;
  // Outside: cells a ball of radius `close` reaches from the top corner of the grid without touching the shell.
  const open = new Uint8Array(total), queue = new Int32Array(total);
  let tail = 1; const top = nx * (ny - 1); open[top] = 1; queue[0] = top;
  const steps = [1, nx, nx * ny];
  for (let head = 0; head < tail; head++) {
    const at = queue[head], where = [at % nx, Math.floor(at / nx) % ny, Math.floor(at / (nx * ny))];
    for (let k = 0; k < 3; k++) for (const side of [-1, 1]) {
      const c = where[k] + side, next = at + side * steps[k];
      if (c < 0 || c >= size[k] || open[next] || far[next] <= edge) continue;
      open[next] = 1; queue[tail++] = next;
    }
  }
  // The marked shell cells stand up to 0.87 of a cell outside the shell, so the outside comes that much closer again.
  const away = squaredDistanceTo(open, size), back = (close / cell + 0.7) ** 2;
  let field = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const d = Math.sqrt(near[i]) / cell, below = Math.floor(i / nx) % ny < floor;
    // The shell keeps a wall of its own, so a part that never seals (a coat tail, a desk leg) stays instead of vanishing.
    field[i] = below ? Math.max(d, 0.5) : away[i] <= back ? d - WALL : -d - WALL;
  }
  // One light blur per axis takes the grid steps out of the closed gaps.
  for (const step of steps) {
    const next = Float32Array.from(field);
    for (let i = step; i < total - step; i++) next[i] = field[i] * 0.6 + (field[i - step] + field[i + step]) * 0.2;
    field = next;
  }
  return surfaceNets(field, size, origin, cell);
}

/** A closed surface where the field crosses zero (negative inside): one vertex per crossed cell, one quad per crossed edge. */
export function surfaceNets(field: Float32Array, [nx, ny, nz]: readonly [number, number, number], origin: number[], cell: number): SkinResult {
  const steps = [1, nx, nx * ny], vertexOf = new Int32Array(field.length).fill(-1), pos: number[] = [], idx: number[] = [];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const at = x + nx * (y + ny * z);
    let n = 0; const sum = [0, 0, 0];
    for (let axis = 0; axis < 3; axis++) for (let q = 0; q < 4; q++) {
      const b = (axis + 1) % 3, c = (axis + 2) % 3, i = at + (q & 1) * steps[b] + (q >> 1) * steps[c], f0 = field[i], f1 = field[i + steps[axis]];
      if (f0 < 0 === f1 < 0) continue;
      n++; sum[axis] += f0 / (f0 - f1); sum[b] += q & 1; sum[c] += q >> 1;
    }
    if (!n) continue;
    vertexOf[at] = pos.length / 3;
    pos.push(origin[0] + (x + sum[0] / n) * cell, origin[1] + (y + sum[1] / n) * cell, origin[2] + (z + sum[2] / n) * cell);
  }
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const at = x + nx * (y + ny * z);
    for (let axis = 0; axis < 3; axis++) {
      const inside = field[at] < 0;
      if (inside === field[at + steps[axis]] < 0) continue;
      const b = steps[(axis + 1) % 3], c = steps[(axis + 2) % 3], q = [vertexOf[at - b - c], vertexOf[at - c], vertexOf[at], vertexOf[at - b]];
      if (!inside) q.reverse();
      idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }
  const out = {positions: Float32Array.from(pos), indices: Uint32Array.from(idx)};
  return {...out, volume: meshVolume(out)};
}

/**
 * The narrowest closing that seals the figure. A hollow shell's volume jumps by half or more once its gaps are shut and hardly
 * grows after that, while every wider closing webs an arm to the body: so take the radius of the last jump.
 */
export function sealFigure(mesh: Mesh, cell: number, radii: readonly number[]): SkinResult & {close: number} {
  const grid = shellGrid(mesh, cell, Math.max(...radii)), tried = radii.map(close => ({...closedSkin(grid, close), close}));
  let sealed = 0;
  for (let i = 1; i < tried.length; i++) if (tried[i].volume > tried[i - 1].volume * 1.3) sealed = i;
  return tried[sealed];
}
