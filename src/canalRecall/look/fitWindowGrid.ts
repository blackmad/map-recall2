/**
 * The shader window grid fitted to each wall (David, 2026-12-23, Hoofdweg: "the partial windows on that column on the left
 * bad"). The grid repeats every bay and storey whatever wall it is painted on, so its position decides whether a wall's end or
 * top cuts a window. Here every wall, a run of flat faces that meet without a corner, gets its own start along the wall and the
 * building one start in height, chosen so that as many windows as possible stand whole and the bays sit centred between the
 * wall's ends. The windows a wall still cuts (a stepped gable, a narrow neck) are listed, so the caller can leave them out.
 */
import { WINDOW_GRID_BAY_M, WINDOW_GRID_STOREY_M } from './windowGridGlsl.ts';
import { gridWindows, isCut, type GridBox, type GridWindow } from './cutWindows.ts';
import { wallFaces } from './windowGridUvs.ts';

type Tri = [number, number, number, number, number, number];
export type Wall = { /** Triangle numbers, and the same triangles in metres along the wall and up. */ tris: number[]; uv: Tri[] };

/** Faces that meet at less than this turn are one wall: a bowed or slightly kinked front keeps its bays running on. */
const SAME_WALL_DEG = 12;

/** The walls of a triangle list, each unrolled: u along the wall (left to right seen from outside), v up. */
export function walls(positions: ArrayLike<number>): Wall[] {
  const faces = wallFaces(positions).map(tris => {
    let sx = 0, sz = 0;
    for (const t of tris) { const p = (k: number) => positions[t * 9 + k], a = [p(3) - p(0), p(4) - p(1), p(5) - p(2)], b = [p(6) - p(0), p(7) - p(1), p(8) - p(2)]; sx += a[1] * b[2] - a[2] * b[1]; sz += a[0] * b[1] - a[1] * b[0]; }
    const l = Math.hypot(sx, sz) || 1, rx = sz / l, rz = -sx / l;
    const uv = tris.map(t => [0, 1, 2].flatMap(k => [positions[t * 9 + 3 * k] * rx + positions[t * 9 + 3 * k + 2] * rz, positions[t * 9 + 3 * k + 1]]) as Tri);
    // the upright ends of the face: plan point, height span and u, for joining it to the next face
    const us = uv.flatMap(q => [q[0], q[2], q[4]]), lo = Math.min(...us), hi = Math.max(...us);
    const end = (at: number) => { const v: number[] = []; let x = 0, z = 0; tris.forEach((t, i) => { for (let k = 0; k < 3; k++) if (Math.abs(uv[i][2 * k] - at) < 0.02) { v.push(uv[i][2 * k + 1]); x = positions[t * 9 + 3 * k]; z = positions[t * 9 + 3 * k + 2]; } }); return { x, z, y0: Math.min(...v), y1: Math.max(...v), u: at }; };
    return { tris, uv, nx: sx / l, nz: sz / l, left: end(lo), right: end(hi) };
  });
  const seen = new Set<number>(), out: Wall[] = [], cos = Math.cos(SAME_WALL_DEG * Math.PI / 180);
  const meets = (a: typeof faces[number]['left'], b: typeof faces[number]['left']) => Math.hypot(a.x - b.x, a.z - b.z) < 0.03 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5;
  for (let i = 0; i < faces.length; i++) {
    if (seen.has(i)) continue;
    seen.add(i); const wall: Wall = { tris: [], uv: [] }, queue: [number, number][] = [[i, 0]];
    while (queue.length) {
      const [f, shift] = queue.pop()!, a = faces[f];
      wall.tris.push(...a.tris); wall.uv.push(...a.uv.map(q => [q[0] + shift, q[1], q[2] + shift, q[3], q[4] + shift, q[5]] as Tri));
      faces.forEach((b, j) => {
        if (seen.has(j) || a.nx * b.nx + a.nz * b.nz < cos) return;
        if (meets(a.right, b.left)) { seen.add(j); queue.push([j, a.right.u + shift - b.left.u]); } else if (meets(a.left, b.right)) { seen.add(j); queue.push([j, a.left.u + shift - b.right.u]); }
      });
    }
    out.push(wall);
  }
  return out;
}

const moved = (uv: readonly Tri[], du: number, dv: number): Tri[] => uv.map(q => [q[0] + du, q[1] + dv, q[2] + du, q[3] + dv, q[4] + du, q[5] + dv]);
export type Fit = { /** Metres u, v for every corner of the list; roofs and flats keep what `flat` gives. */ uvs: number[]; cut: { wall: Wall; du: number; dv: number; window: GridWindow }[]; windows: number };

export function fitWindowGrid(positions: ArrayLike<number>, box: GridBox, flat: ArrayLike<number>): Fit {
  const all = walls(positions), uvs = Array.from(flat), B = WINDOW_GRID_BAY_M, S = WINDOW_GRID_STOREY_M;
  // along the wall: a window or a gap between two in the middle, else a quarter bay to either side
  const best = (w: Wall, dv: number) => {
    const us = w.uv.flatMap(q => [q[0], q[2], q[4]]), mid = (Math.min(...us) + Math.max(...us)) / 2, centre = (box[0] + box[2]) / 2 * B;
    let pick: { du: number; cut: number; whole: number; score: number } | undefined;
    [0, B / 2, B / 4, -B / 4].forEach((off, i) => {
      const du = centre + off - mid, g = gridWindows(moved(w.uv, du, dv), box), cut = g.filter(isCut).length, whole = g.length - cut, score = whole - 1.5 * cut - i * 0.01;
      if (!pick || score > pick.score + 1e-9) pick = { du, cut, whole, score };
    });
    return pick!;
  };
  // in height: one start for the whole building, so its storeys run round the corners
  let dv = 0, top = -Infinity;
  const foot = Math.min(...all.flatMap(w => w.uv.flatMap(q => [q[1], q[3], q[5]])));
  for (let k = -3; k <= 5; k++) {
    const at = k * 0.16 - foot, score = all.reduce((s, w) => s + best(w, at).score, 0) - Math.abs(k) * 0.02 * all.length;
    if (score > top) { top = score; dv = at; }
  }
  const cut: Fit['cut'] = []; let windows = 0;
  for (const w of all) {
    const { du } = best(w, dv), uv = moved(w.uv, du, dv);
    w.tris.forEach((t, i) => { for (let k = 0; k < 6; k++) uvs[t * 6 + k] = uv[i][k]; });
    for (const g of gridWindows(uv, box)) { windows++; if (isCut(g)) cut.push({ wall: w, du, dv, window: g }); }
  }
  return { uvs, cut, windows };
}
