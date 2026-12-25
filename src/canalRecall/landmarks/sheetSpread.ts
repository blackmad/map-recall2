/**
 * First half of the face resolver: small parts. Much glass, frames, bands, signs and trim is a bare sheet or a small block whose front stands on the
 * plane of an unbroken wall, or a centimetre or two in front of it. Cutting the wall away behind it costs triangles and opens a slot along its
 * edge, so its front is moved out instead, just far enough (`gap`) to hold its place at 200 m: a sheet moves as a whole, a block grows deeper,
 * and what is mounted on it moves along. A front stays put, and faceResolver.ts cuts behind it, when the move would bring it to or through
 * something solid in front of it, past `most`, or out of the box the file can store.
 */
import {PatchOrder, PlaneCells, RESOLVER_DEFAULTS, dot, labelPatches, pickOnTie, readTriangles, type ResolverOptions, type ResolverSoup, type V3} from './faceGeometry';

export interface FrontMoves {/** By vertex number: how far it moves (m). */ shift: Map<number, V3>; /** The fronts that move, and how far. */ distances: number[]}

/** A piece with more triangles is a building or a wing, not a part mounted on one: its fronts stay where they are. */
const PART_MAX_TRIANGLES = 300;

export function spreadSheets(s: ResolverSoup, options: Partial<ResolverOptions> & {most?: number; inside?: {min: V3; max: V3}; /** Fronts at these places stay: moving them made a window read wrongly (resolve-file.ts). */ hold?: {at: V3; /** How near a front has to be to stay (m). */ reach: number}[]} = {}): FrontMoves {
  const o = {...RESOLVER_DEFAULTS, most: 0.1, ...options}, cosTol = Math.cos((o.angle * Math.PI) / 180), none: FrontMoves = {shift: new Map(), distances: []};
  const tris = readTriangles(s), patchArea = labelPatches(tris, cosTol), flat = Math.max(o.tie, 0.002);
  // Connected pieces, whatever their material.
  const parent = tris.map((_, i) => i), find = (i: number): number => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; }, at = new Map<string, number>();
  tris.forEach((t, i) => t.p.forEach(q => {
    const key = `${Math.round(q[0] * 1e3)},${Math.round(q[1] * 1e3)},${Math.round(q[2] * 1e3)}`, j = at.get(key);
    if (j === undefined) at.set(key, i); else parent[find(i)] = find(j);
  }));
  const pieces = new Map<number, number[]>();
  tris.forEach((_, i) => { const r = find(i), l = pieces.get(r); if (l) l.push(i); else pieces.set(r, [i]); });
  // The fronts of the small pieces: the triangles of one piece on one plane, facing one way, with every corner of the piece on that plane.
  // `unit` names the front a triangle belongs to; a big piece is one unit that cannot move.
  interface Front {n: V3; tris: number[]; corners: V3[]}
  const fronts = new Map<number, Front>(), unit = new Int32Array(tris.length);
  for (const [root, list] of pieces) {
    if (list.length > PART_MAX_TRIANGLES) { for (const i of list) unit[i] = root; continue; }
    const rest = new Set(list.slice().sort((a, b) => tris[b].area - tris[a].area || a - b));
    for (const seed of rest) {
      // By place, hardly by normal: a rounded file tilts the small triangles of a letter by several degrees, and they must not part from the rest.
      const T = tris[seed], on = [...rest].filter(i => dot(tris[i].n, T.n) > 0.5 && tris[i].p.every(q => Math.abs(dot(T.n, q) - T.d) < flat));
      for (const i of on) { rest.delete(i); unit[i] = seed; }
      fronts.set(seed, {n: T.n, tris: on, corners: list.flatMap(i => tris[i].p.filter(q => Math.abs(dot(T.n, q) - T.d) < flat))});
    }
  }
  if (!fronts.size) return none;

  // What lies behind and in front of each front: [the other unit, how far].
  const behind = new Map<number, [number, number][]>(), infront = new Map<number, [number, number][]>(), stuck = new Set<number>();
  const note = (m: Map<number, [number, number][]>, k: number, v: [number, number]) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
  const reach = o.most + o.gap, cells = new PlaneCells(tris, reach), skip = (a: number, b: number) => tris[a].m === tris[b].m || (!fronts.has(unit[a]) && !fronts.has(unit[b])), order = new PatchOrder(tris, cells, s.positions, o.tilt, cosTol, skip);
  cells.overlaps(reach, cosTol, skip, (q, r, lo, hi) => {
    const Q = unit[q], R = unit[r];
    if (Q === R) return;
    if (lo < -o.tie && hi > o.tie) { stuck.add(Q); stuck.add(R); return; }
    const qInFront = hi > o.tie || (lo >= -o.tie && pickOnTie(tris[q], tris[r], s.materials, patchArea, order) === tris[q]);
    const [front, rear, h] = qInFront ? [Q, R, Math.max(0, lo)] : [R, Q, Math.max(0, -hi)];
    if (fronts.has(front)) note(behind, front, [rear, h]);
    if (fronts.has(rear)) note(infront, rear, [front, h]);
  });

  const move = new Map<number, number>(), blocked = new Set<number>(stuck);
  if (o.hold?.length) for (const [id, {corners}] of fronts) {
    const lo = [0, 1, 2].map(k => Math.min(...corners.map(q => q[k]))), hi = [0, 1, 2].map(k => Math.max(...corners.map(q => q[k])));
    if (o.hold.some(h => h.at.every((x, k) => x >= lo[k] - h.reach && x <= hi[k] + h.reach))) blocked.add(id);
  }
  // Longest path from the wall outwards. A front that cannot move puts its neighbours back in question, so repeat until nothing changes.
  for (let round = 0; round < 200; round++) {
    let changed = false, restart = false;
    for (const [id, front] of fronts) {
      if (blocked.has(id)) continue;
      let need = 0;
      for (const [rear, h] of behind.get(id) ?? []) need = Math.max(need, (move.get(rear) ?? 0) + o.gap - h);
      if (need < 1e-4 || need <= (move.get(id) ?? 0) + 1e-6) continue;
      const {n, corners} = front, room = (infront.get(id) ?? []).every(([other, h]) => (fronts.has(other) && !blocked.has(other)) || h >= need + o.tie);
      const fits = !o.inside || corners.every(q => q.every((x, k) => x + n[k] * need >= o.inside!.min[k] && x + n[k] * need <= o.inside!.max[k]));
      if (need > o.most || !room || !fits) { blocked.add(id); restart = true; } else move.set(id, need);
      changed = true;
    }
    if (restart) move.clear();
    if (!changed) return {shift: shifts([...move].map(([id, by]) => ({root: find(id), n: fronts.get(id)!.n, d: tris[id].d, by}))), distances: [...move.values()]};
  }
  return none; // two fronts that each claim to be ahead: leave them to the cutter

  /** Every corner of a piece that lies on a moving front goes with it; a corner on two moving fronts ends up on both. */
  function shifts(moves: {root: number; n: V3; d: number; by: number}[]): Map<number, V3> {
    const byPiece = new Map<number, typeof moves>(), out = new Map<number, V3>();
    for (const m of moves) { const l = byPiece.get(m.root); if (l) l.push(m); else byPiece.set(m.root, [m]); }
    for (const [root, list] of byPiece) for (const i of pieces.get(root)!) for (let k = 0; k < 3; k++) {
      const v = s.indices[tris[i].i * 3 + k], q = tris[i].p[k];
      if (out.has(v)) continue;
      const on = list.filter(m => Math.abs(dot(m.n, q) - m.d) < flat), by: V3 = [0, 0, 0];
      if (!on.length) continue;
      for (let pass = 0; pass < (on.length > 1 ? 12 : 1); pass++) for (const m of on) { const lack = m.by - dot(by, m.n); for (let c = 0; c < 3; c++) by[c] += lack * m.n[c]; }
      out.set(v, by);
    }
    return out;
  }
}
