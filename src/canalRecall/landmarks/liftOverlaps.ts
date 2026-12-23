// A far model's faces that lie on each other. The lod2 bake (scripts/landmarks/build-landmark-lods.ts) simplifies under a
// 0.5 m bound, so a pane that stood 3 cm before its wall ends up in it, and at 300 m the two flicker by whole windows
// (Valley on the Zuidas, 2026-12-23; 233 of 1,011 far models had more than 5 m2 of it). The smaller patch of each such
// pair is the pane, the band or the panel: it moves out along its own normal, 12 cm before the larger one.

/** How far before the larger face the smaller one stands, metres: over the depth buffer's step at 500 m (9 cm, near plane 0.17 m), under a pixel there. */
export const LIFT_M = 0.12;
/** A smaller patch further than this behind the larger one is really behind it, and stays there. */
export const BEHIND_M = 0.06;
const COS_SAME_WAY = 0.995, CELL_M = 4;

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

interface Face { v: [V, V, V]; n: V; area: number; patch: number; lifted: number }

/** Whether `p`, moved onto the face's plane, is inside it. */
function covers(f: Face, p: V): boolean {
  for (let k = 0; k < 3; k++) if (dot(cross(sub(f.v[(k + 1) % 3], f.v[k]), sub(p, f.v[k])), f.n) < -1e-6) return false;
  return true;
}

/** Centroid, corners and edge middles, a little inside the face. */
function samples(f: Face): V[] {
  const [a, b, c] = f.v, mid: V = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
  const inward = (p: V): V => [p[0] + (mid[0] - p[0]) * 0.1, p[1] + (mid[1] - p[1]) * 0.1, p[2] + (mid[2] - p[2]) * 0.1];
  const half = (p: V, q: V): V => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  return [mid, ...[a, b, c, half(a, b), half(b, c), half(c, a)].map(inward)];
}

/** Lifts overlapping patches apart in place; `positions` holds nine numbers per face, `classOf` its material. Returns the faces moved. */
export function liftOverlaps(positions: Float32Array, classOf: (face: number) => number): number {
  const count = positions.length / 9, faces: Face[] = [], parent = Array.from({ length: count }, (_, i) => i);
  const find = (i: number): number => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const at = new Map<string, number[]>();
  for (let i = 0; i < count; i++) {
    const p = positions.subarray(i * 9, i * 9 + 9), v: [V, V, V] = [[p[0], p[1], p[2]], [p[3], p[4], p[5]], [p[6], p[7], p[8]]];
    const c = cross(sub(v[1], v[0]), sub(v[2], v[0])), l = Math.hypot(...c);
    faces.push({ v, n: l ? [c[0] / l, c[1] / l, c[2] / l] : [0, 0, 0], area: l / 2, patch: i, lifted: 0 });
    // One patch: faces of one material that share a corner and face one way.
    for (const q of v) {
      const key = `${classOf(i)}|${q.map(x => Math.round(x * 1000)).join()}`, here = at.get(key);
      if (!here) { at.set(key, [i]); continue; }
      for (const j of here) if (dot(faces[i].n, faces[j].n) > 0.9999) parent[find(i)] = find(j);
      here.push(i);
    }
  }
  const area = new Map<number, number>(), members = new Map<number, number[]>(), grid = new Map<string, number[]>();
  const cells = (f: Face): string[] => {
    const lo = [0, 1, 2].map(k => Math.floor((Math.min(f.v[0][k], f.v[1][k], f.v[2][k]) - LIFT_M) / CELL_M)), hi = [0, 1, 2].map(k => Math.floor((Math.max(f.v[0][k], f.v[1][k], f.v[2][k]) + LIFT_M) / CELL_M)), out: string[] = [];
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) out.push(`${x},${y},${z}`);
    return out;
  };
  const enter = (i: number) => { for (const c of cells(faces[i])) { const l = grid.get(c); if (l) l.push(i); else grid.set(c, [i]); } };
  faces.forEach((f, i) => { f.patch = find(i); area.set(f.patch, (area.get(f.patch) ?? 0) + f.area); const l = members.get(f.patch); if (l) l.push(i); else members.set(f.patch, [i]); });
  let moved = 0;
  // Largest first, so each patch is lifted off patches that already stand where they stay.
  for (const patch of [...members.keys()].sort((a, b) => area.get(b)! - area.get(a)! || a - b)) {
    const own = members.get(patch)!, kind = classOf(own[0]), near = new Set<number>();
    for (const i of own) for (const c of cells(faces[i])) for (const j of grid.get(c) ?? []) near.add(j);
    let lift = 0;
    for (const i of own) {
      const f = faces[i], points = samples(f);
      if (!f.area) continue;
      for (const j of near) {
        const g = faces[j];
        if (classOf(j) === kind || !g.area || dot(f.n, g.n) < COS_SAME_WAY) continue;
        const gap = (p: V) => dot(sub(p, g.v[0]), g.n);
        // Behind or before: as they stood; how far out: from where the larger one stands now.
        const over = (d: number) => d + g.lifted > -BEHIND_M && d < LIFT_M;
        for (const p of points) { const d = gap(p); if (over(d) && covers(g, p)) lift = Math.max(lift, LIFT_M - d); }
        for (const p of samples(g)) if (covers(f, p)) { const d = dot(sub(f.v[0], p), g.n); if (over(d)) lift = Math.max(lift, LIFT_M - d); }
      }
    }
    if (lift > 0.001) for (const i of own) {
      const f = faces[i];
      f.v = f.v.map(p => [p[0] + f.n[0] * lift, p[1] + f.n[1] * lift, p[2] + f.n[2] * lift]) as [V, V, V];
      f.lifted = lift;
      positions.set(f.v.flat(), i * 9);
      moved++;
    }
    own.forEach(enter);
  }
  return moved;
}
