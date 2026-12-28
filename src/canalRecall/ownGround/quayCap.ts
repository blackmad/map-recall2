// What a quay's coping lies on. The wall used to take its height from the relief alone. The pavement is drawn up to 25 cm
// over that, and the land's own triangles a centimetre or two, so along half of the canal quays the coping lay buried and
// showed only in pieces (Weteringschans 52.358156, 4.898509, David 2026-12-23: "why doesn't grey bar continue").

import { drawnOver } from './decks.js';
import type { MeshArrays } from './drape.js';
import type { GroundLayer } from './groundCell.js';
import type { HeightFn, Vec2 } from './surface.js';

/** The coping lies on at most this much (m) over the relief: anything higher is a track, a wall or a deck, not a pavement. */
export const COPING_RAISE_MAX_M = 0.4;
/** What the coping lies on where it is drawn over the relief, and the greens that end the bank softly instead. */
export const COPING_ON: readonly GroundLayer[] = ['land', 'square', 'parking', 'asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'kerb', 'bare', 'parkPath', 'parkGravel'];
export const COPING_UNDER: readonly GroundLayer[] = ['park', 'wood', 'lawn', 'bed', 'shrub', 'garden', 'pond', 'hedge'];
/** Only triangles this near (m) a shore are looked at. */
const NEAR_M = 4;

/** copingBase's answer at a point; `highest`: the highest of several points, or `over` when none is higher; `green`: a green lies on top here. */
export type CopingBase = HeightFn & { highest(points: readonly Vec2[], over: number): number; green(x: number, y: number): boolean };

/** The triangles whose box comes near one of these lines. */
function nearLines(meshes: readonly MeshArrays[], lines: readonly (readonly Vec2[])[]): { mesh: MeshArrays[]; box: [number, number, number, number] } {
  const cells = new Set<number>(), key = (i: number, j: number) => (i + 8192) * 16384 + j + 8192;
  const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const l of lines) for (let k = 0; k + 1 < l.length; k++) {
    const [ax, ay] = l[k], [bx, by] = l[k + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / NEAR_M));
    for (let s = 0; s <= n; s++) {
      const x = ax + (bx - ax) * s / n, y = ay + (by - ay) * s / n;
      box[0] = Math.min(box[0], x - 1); box[1] = Math.min(box[1], y - 1); box[2] = Math.max(box[2], x + 1); box[3] = Math.max(box[3], y + 1);
      const i = Math.floor(x / NEAR_M), j = Math.floor(y / NEAR_M);
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) cells.add(key(i + di, j + dj));
    }
  }
  const mesh = meshes.map(({ positions: P, indices: I }) => {
    const indices: number[] = [];
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const i0 = Math.floor(Math.min(P[a], P[b], P[c]) / NEAR_M), i1 = Math.floor(Math.max(P[a], P[b], P[c]) / NEAR_M);
      const j0 = Math.floor(Math.min(P[a + 1], P[b + 1], P[c + 1]) / NEAR_M), j1 = Math.floor(Math.max(P[a + 1], P[b + 1], P[c + 1]) / NEAR_M);
      let near = false;
      for (let i = i0; i <= i1 && !near; i++) for (let j = j0; j <= j1 && !near; j++) near = cells.has(key(i, j));
      if (near) indices.push(I[t], I[t + 1], I[t + 2]);
    }
    return { positions: P, indices } as MeshArrays;
  });
  return { mesh, box };
}

/**
 * The height the coping must lie on along these shores: the highest of the land and the paving as they are drawn, or
 * -Infinity where there is nothing to lie on. Where a green lies on top the bank is soft: no stone is raised through it.
 */
export function copingBase(hard: readonly MeshArrays[], green: readonly MeshArrays[], shores: readonly (readonly Vec2[])[], relief: HeightFn): CopingBase {
  if (!shores.length) return Object.assign(() => -Infinity, { highest: (_: readonly Vec2[], over: number) => over, green: () => false });
  const h = nearLines(hard, shores), g = nearLines(green, shores), onHard = drawnOver(h.mesh, h.box), onGreen = drawnOver(g.mesh, g.box);
  // The relief is by far the dearest of the three to ask, so it comes last, and `highest` asks from the top down.
  const drawn = (x: number, y: number) => { const z = onHard(x, y); return onGreen(x, y) > z ? -Infinity : z; };
  const low = (x: number, y: number, z: number) => !(z > relief(x, y) + COPING_RAISE_MAX_M);
  const at = (x: number, y: number) => { const z = drawn(x, y); return z === -Infinity || low(x, y, z) ? z : -Infinity; };
  const highest = (points: readonly Vec2[], over: number) =>
    points.map(([x, y]) => ({ x, y, z: drawn(x, y) })).filter(q => q.z > over).sort((a, b) => b.z - a.z).find(q => low(q.x, q.y, q.z))?.z ?? over;
  return Object.assign(at, { highest, green: (x: number, y: number) => onGreen(x, y) > onHard(x, y) });
}

/** The paving alone, without the land and the kerbs. */
export const PAVED: readonly GroundLayer[] = COPING_ON.filter(l => l !== 'land' && l !== 'bare' && l !== 'kerb');
/** What grows beside the quay, or is laid out in a park there: no paving is put under it (cornerPaving.ts). */
export const GREEN: readonly GroundLayer[] = ['lawn', 'garden', 'park', 'wood', 'bed', 'shrub', 'bark', 'sand', 'parkGravel', 'parkPath', 'turf'];
/** The top of the paving as it is drawn near these shores, -Infinity where none is. */
export function pavedTop(paved: readonly MeshArrays[], shores: readonly (readonly Vec2[])[]): HeightFn {
  if (!shores.length) return () => -Infinity;
  const h = nearLines(paved, shores);
  return drawnOver(h.mesh, h.box);
}

/** Every this far (m) along a shore the buried coping is asked for; and how deep (m) it lies before it counts. */
const ASK_M = 0.25, BURIED_M = 0.002;
/**
 * How much of these shores' coping (`quay`: the drawn quay's height) lies under what is drawn beside it (`base`, copingBase),
 * in metres, with the longest run. A stretch without a coping (under a bridge, where a street runs over the shore) is not asked.
 */
export function buriedCoping(shores: readonly (readonly Vec2[])[], quay: HeightFn, base: HeightFn, capM: number): { quayM: number; buriedM: number; worst: { m: number; at: Vec2 } | null } {
  let quayM = 0, buriedM = 0, worst: { m: number; at: Vec2 } | null = null;
  for (const l of shores) {
    let run = 0, from: Vec2 = [0, 0];
    for (let k = 0; k + 1 < l.length; k++) {
      const dx = l[k + 1][0] - l[k][0], dy = l[k + 1][1] - l[k][1], len = Math.hypot(dx, dy), n = Math.max(1, Math.round(len / ASK_M));
      if (len < 1e-3) continue;
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = l[k][0] + dx * t + dy / len * capM / 2, y = l[k][1] + dy * t - dx / len * capM / 2, q = quay(x, y), over = q === -Infinity ? NaN : base(x, y) - q;
        if (over !== over) { run = 0; continue; }
        quayM += len / n;
        if (!(over > BURIED_M)) { run = 0; continue; }
        buriedM += len / n;
        if (!run) from = [x, y];
        run += len / n;
        if (!worst || run > worst.m) worst = { m: run, at: from };
      }
    }
  }
  return { quayM, buriedM, worst };
}
