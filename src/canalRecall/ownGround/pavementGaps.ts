/**
 * Small holes in the survey's pavement, filled with the pavement round them.
 *
 * The survey leaves a hole in a pavement for every post, pillar, wall, kiosk and utility box: they are filed as buildings
 * or structures. Nothing paves such a hole, so the bare land shows at its bottom, 14 cm down, wherever what stands there
 * is not drawn, or drawn a little smaller or elsewhere (2026-12-26: the passage of the Cooperatiehof 52.350615, 4.899701,
 * Waterlooplein 131 52.368538, 4.902182, along the walls of the Namenmonument 52.365905, 4.904789). Pavement under a
 * post that is drawn does no harm.
 *
 * `pavementGaps` finds the holes, `fillGaps` lays the paving in those that `inside` names. Holes with a garden, a hedge or
 * a square of their own in them are drawn already: scripts/own-ground/build-pavement-gaps.ts asks the built ground which.
 */
import { pointInside } from './ringPoint.js';
import { kerbBetween, type EncodedLine, type RoadCell, type RoadClass, type RoadSurface } from './roadCells.js';

type P = [number, number];
/** No hole larger than this (m²), unless it is narrower than GAP_NARROW_M; then up to GAP_LONG_M2. */
export const GAP_MAX_M2 = 12, GAP_NARROW_M = 1.2, GAP_LONG_M2 = 60;
/** Smaller holes are left (m²): nobody sees them. */
export const GAP_MIN_M2 = 0.05;
const HIGH: ReadonlySet<RoadClass> = new Set<RoadClass>(['foot', 'pedestrian', 'driveway', 'island', 'square']);

/** A hole: its ring in decimetres (clockwise), and the polygon with the longest pavement edge along it. */
export interface PavementGap { ring: P[]; m2: number; cell: number; like: number; /** Its edges along the road: kerbs once it is paved. */ low: [P, P][]; /** A point on the pavement beside it. */ beside: P }
export interface FilledPiece { cell: number; ring: P[]; likeCell: number; like: P[] }

const decode = (e: readonly number[]): P[] => { const out: P[] = []; let x = 0, y = 0; for (let i = 0; i + 1 < e.length; i += 2) { x += e[i]; y += e[i + 1]; out.push([x, y]); } return out; };
const encode = (pts: readonly P[]): EncodedLine => { const out: number[] = []; let x = 0, y = 0; for (const [a, b] of pts) { out.push(a - x, b - y); x = a; y = b; } return out; };
const key = (p: P) => `${p[0]},${p[1]}`;
const same = (a: P, b: P) => a[0] === b[0] && a[1] === b[1];
const signed = (r: readonly P[]) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
export const insideRing = (r: readonly P[], x: number, y: number): boolean => { let on = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; };

interface Edge { a: P; b: P; cell: number; i: number; used: boolean }

/** The small holes that pavement borders, over all cells at once: a pavement may lie in one cell and the hole's other side in the next. */
export function pavementGaps(cells: readonly RoadCell[]): PavementGap[] {
  const once = new Map<string, Edge | null>();
  cells.forEach((cell, c) => cell.surfaces.forEach((s, i) => {
    if (s.h !== 0) return;
    s.r.forEach((e, k) => {
      const r = decode(e).filter((p, j, all) => !same(p, all[(j + all.length - 1) % all.length]));
      // The polygon on the left of its edges: the outer ring counter-clockwise, its holes clockwise.
      if ((signed(r) > 0) !== (k === 0)) r.reverse();
      r.forEach((a, j) => { const b = r[(j + 1) % r.length], ka = key(a), kb = key(b), id = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`; once.set(id, once.has(id) ? null : { a, b, cell: c, i, used: false }); });
    });
  }));
  // Under a bridge or viaduct a hole is a pillar's, and the pillar stands in it (the viaduct pillars, 2026-12-26).
  const decks = cells.flatMap(c => c.surfaces.filter(s => s.h >= 1).map(s => { const r = decode(s.r[0]), xs = r.map(p => p[0]), ys = r.map(p => p[1]); return { r, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; }));
  const underDeck = ([x, y]: P) => decks.some(d => x >= d.x0 && x <= d.x1 && y >= d.y0 && y <= d.y1 && insideRing(d.r, x, y));
  const from = new Map<string, Edge[]>();
  for (const e of once.values()) if (e) { const k = key(e.a), l = from.get(k); if (l) l.push(e); else from.set(k, [e]); }
  const out: PavementGap[] = [];
  for (const l of from.values()) for (const first of l) {
    if (first.used) continue;
    const loop: Edge[] = [];
    let at: Edge | undefined = first;
    while (at && !at.used) {
      at.used = true; loop.push(at);
      const { a, b }: Edge = at, back = Math.atan2(b[1] - a[1], b[0] - a[0]);
      // Where holes touch at a corner, the tightest way round the hole: the sharpest turn to the right.
      const turn = (e: Edge) => { const d = Math.atan2(e.b[1] - b[1], e.b[0] - b[0]) - back; return (d + 3 * Math.PI) % (2 * Math.PI) - Math.PI; };
      at = (from.get(key(b)) ?? []).filter(e => !e.used || e === first).sort((p, q) => turn(p) - turn(q))[0];
    }
    if (at !== first) continue;
    const ring = loop.map(e => e.a), m2 = -signed(ring) / 100;
    if (m2 < GAP_MIN_M2) continue;
    const metres = (e: Edge) => Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]) / 10, round = loop.reduce((s, e) => s + metres(e), 0);
    if (m2 > (2 * m2 / round < GAP_NARROW_M ? GAP_LONG_M2 : GAP_MAX_M2) || new Set(ring.map(key)).size < ring.length || underDeck(pointInside(ring))) continue;
    const along = new Map<string, { e: Edge; m: number }>();
    for (const e of loop) if (HIGH.has(cells[e.cell].surfaces[e.i].c)) { const k = `${e.cell}/${e.i}`, was = along.get(k); if (was) was.m += metres(e); else along.set(k, { e, m: metres(e) }); }
    const most = [...along.values()].sort((p, q) => q.m - p.m)[0];
    // Pavement round half of it at least: a gap in the road with a pavement on one side is something else.
    if (!most || [...along.values()].reduce((s, q) => s + q.m, 0) < round / 2) continue;
    // 15 cm into the pavement from the middle of its longest edge (the pavement lies on the left of its edges).
    const { a, b } = loop.filter(e => e.cell === most.e.cell && e.i === most.e.i).sort((p, q) => metres(q) - metres(p))[0], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const beside: P = [(a[0] + b[0]) / 2 - (b[1] - a[1]) / l * 1.5, (a[1] + b[1]) / 2 + (b[0] - a[0]) / l * 1.5];
    const c = cells[most.e.cell].surfaces[most.e.i].c;
    out.push({ ring, m2, cell: most.e.cell, like: most.e.i, low: loop.filter(e => kerbBetween({ c, h: 0 }, { c: cells[e.cell].surfaces[e.i].c, h: 0 })).map(e => [e.a, e.b]), beside });
  }
  return out;
}

/** The cells with paving in every gap that holds one of the points of `inside` (decimetres). */
export function fillGaps(cells: readonly RoadCell[], inside: readonly P[]): { cells: RoadCell[]; filled: number; m2: number; made: FilledPiece[] } {
  const G = 200, grid = new Map<string, P[]>();
  for (const p of inside) { const k = `${Math.floor(p[0] / G)},${Math.floor(p[1] / G)}`, l = grid.get(k); if (l) l.push(p); else grid.set(k, [p]); }
  const named = (r: readonly P[]) => {
    const xs = r.map(p => p[0]), ys = r.map(p => p[1]);
    for (let i = Math.floor(Math.min(...xs) / G); i <= Math.floor(Math.max(...xs) / G); i++) for (let j = Math.floor(Math.min(...ys) / G); j <= Math.floor(Math.max(...ys) / G); j++) if (grid.get(`${i},${j}`)?.some(p => insideRing(r, p[0], p[1]))) return true;
    return false;
  };
  const add = new Map<number, { surfaces: RoadSurface[]; kerbs: EncodedLine[] }>(), made: FilledPiece[] = [];
  let m2 = 0;
  for (const g of pavementGaps(cells)) {
    if (!named(g.ring)) continue;
    const ring = [...g.ring].reverse(), { r: outline, ...as } = cells[g.cell].surfaces[g.like], to = add.get(g.cell) ?? { surfaces: [], kerbs: [] };
    to.surfaces.push({ ...as, r: [encode(ring)] });
    if (!as.f) for (const e of g.low) to.kerbs.push(encode(e));
    add.set(g.cell, to); m2 += g.m2;
    made.push({ cell: g.cell, ring, likeCell: g.cell, like: decode(outline[0]) });
  }
  return { cells: cells.map((c, i) => { const a = add.get(i); return a ? { ...c, surfaces: [...c.surfaces, ...a.surfaces], kerbs: [...c.kerbs, ...a.kerbs] } : c; }), filled: made.length, m2, made };
}
