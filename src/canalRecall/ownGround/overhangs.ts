// Long survey polygons cut at the map square borders (lane small-pieces-20261222; the Uitdammerdijk, 52.38309, 5.00880).
//
// A road or park polygon is filed in the 1 km cell of its middle and that cell draws it whole. The near cells are built
// in full (within 350 m of the rider), the rest coarse and without the survey: a verge that ran 600 m into the next cell
// was drawn while its own cell was near, and vanished when it was not. The cell it lay in had left its land out below it,
// so the sky showed: on the Uitdammerdijk a strip 2 m wide beside the road. 2,211 road and 478 park polygons reach more
// than OVERHANG_M over a border.
//
// Offline (scripts/own-ground/build-overhangs.ts), over all cells at once: such a polygon is cut on the border lines and
// each cell gets its own part. The cut adds a vertex on every edge it crosses, and the same vertex goes into every other
// polygon and kerb with that edge, so that rounding to the extract's decimetres opens no seam between them. Bridge decks
// (h >= 1) stay whole: whether a deck polygon is drawn is decided for the polygon as one.
// Pure.

import polygonClipping, { type MultiPolygon, type Polygon } from 'polygon-clipping';
import type { EncodedLine } from './roadCells.js';

type P = [number, number];
/** A polygon stays whole while it reaches no further than this past its own cell (dm). Past it a rider meets the gap. */
export const OVERHANG_DM = 500;
/** A part smaller than this stays with the polygon's own cell (dm²). */
const MIN_PART_DM2 = 100;

export interface OverhangCell {
  key: string;
  surfaces: { r: EncodedLine[]; h?: number; k?: string; f?: 1; /** Set on the parts of a cut polygon. */ p?: 1 }[];
  kerbs?: EncodedLine[];
}
/** A cell's rectangle in whole decimetres: x0, y0, x1, y1. */
export type DmRect = readonly [number, number, number, number];
export interface OverhangStats { cut: number; parts: number; movedM2: number; kerbs: number }

const decode = (e: readonly number[]): P[] => {
  const out: P[] = [];
  let x = 0, y = 0;
  for (let i = 0; i + 1 < e.length; i += 2) { x += e[i]; y += e[i + 1]; out.push([x, y]); }
  return out;
};
const encode = (pts: readonly P[]): EncodedLine => {
  const out: number[] = [];
  let x = 0, y = 0;
  for (const [px, py] of pts) { out.push(px - x, py - y); x = px; y = py; }
  return out;
};
const edgeKey = (a: P, b: P): string => (a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]) ? `${a[0]},${a[1]}|${b[0]},${b[1]}` : `${b[0]},${b[1]}|${a[0]},${a[1]}`);
const area = (r: readonly P[]): number => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(a / 2); };
const areaOf = (m: MultiPolygon): number => m.reduce((s, p) => s + p.reduce((q, r, i) => q + (i ? -1 : 1) * area(r as P[]), 0), 0);
const boxOf = (r: readonly P[]): DmRect => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };

/** Rounded points where an edge crosses the border lines, from the edge key's first end to its second. */
function crossings(a: P, b: P, xs: readonly number[], ys: readonly number[]): P[] {
  const at: [number, P][] = [];
  for (const x of xs) if ((a[0] < x) !== (b[0] < x) && a[0] !== x && b[0] !== x) { const t = (x - a[0]) / (b[0] - a[0]); at.push([t, [x, Math.round(a[1] + (b[1] - a[1]) * t)]]); }
  for (const y of ys) if ((a[1] < y) !== (b[1] < y) && a[1] !== y && b[1] !== y) { const t = (y - a[1]) / (b[1] - a[1]); at.push([t, [Math.round(a[0] + (b[0] - a[0]) * t), y]]); }
  return at.sort((p, q) => p[0] - q[0]).map(q => q[1]);
}

/** Cut the overhanging ground polygons of all `cells` at the borders. Cells without a change come back as they are. */
export function cutOverhangs<C extends OverhangCell>(cells: readonly C[], rectOf: (key: string) => DmRect, whole: (s: C['surfaces'][number]) => boolean = () => false): { cells: C[]; stats: OverhangStats } {
  const rects = cells.map(c => rectOf(c.key)), stats: OverhangStats = { cut: 0, parts: 0, movedM2: 0, kerbs: 0 };
  // 1. The polygons to cut, and the vertices their edges get on the borders.
  const picked: { cell: number; surface: number; into: number[] }[] = [], added = new Map<string, P[]>();
  const over = (b: DmRect, r: DmRect) => b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1];
  cells.forEach((cell, ci) => cell.surfaces.forEach((s, si) => {
    if ((s.h ?? 0) !== 0 || whole(s)) return;
    const rings = s.r.map(decode), b = boxOf(rings[0]), own = rects[ci];
    if (b[0] >= own[0] - OVERHANG_DM && b[1] >= own[1] - OVERHANG_DM && b[2] <= own[2] + OVERHANG_DM && b[3] <= own[3] + OVERHANG_DM) return;
    const into = rects.flatMap((r, i) => (i !== ci && over(b, r) ? [i] : []));
    if (!into.length) return;
    picked.push({ cell: ci, surface: si, into });
    const xs = [...new Set(into.flatMap(i => [rects[i][0], rects[i][2]]))], ys = [...new Set(into.flatMap(i => [rects[i][1], rects[i][3]]))];
    for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const k = edgeKey(ring[j], ring[i]);
      if (added.has(k)) continue;
      const [first, second] = k.startsWith(`${ring[j][0]},${ring[j][1]}|`) ? [ring[j], ring[i]] : [ring[i], ring[j]];
      const pts = crossings(first, second, xs, ys);
      if (pts.length) added.set(k, pts);
    }
  }));
  if (!picked.length) return { cells: [...cells], stats };
  const withAdded = (pts: P[], closed: boolean): P[] | null => {
    const out: P[] = [];
    let changed = false;
    const put = (p: P) => { const l = out[out.length - 1]; if (!l || l[0] !== p[0] || l[1] !== p[1]) out.push(p); };
    for (let i = 0; i < pts.length; i++) {
      put(pts[i]);
      if (i === pts.length - 1 && !closed) break;
      const next = pts[(i + 1) % pts.length], k = edgeKey(pts[i], next), extra = added.get(k);
      if (!extra) continue;
      changed = true;
      for (const p of k.startsWith(`${pts[i][0]},${pts[i][1]}|`) ? extra : [...extra].reverse()) put(p);
    }
    if (closed && out.length > 1 && out[0][0] === out[out.length - 1][0] && out[0][1] === out[out.length - 1][1]) out.pop();
    return changed ? out : null;
  };
  // 2. Those vertices, in every polygon and kerb that has the edge.
  const surfaces = cells.map(c => c.surfaces.map(s => {
    const r = s.r.map(e => { const p = withAdded(decode(e), true); return p ? encode(p) : e; });
    return r.some((e, i) => e !== s.r[i]) ? { ...s, r } : s;
  }));
  const kerbs = cells.map(c => c.kerbs?.map(e => { const p = withAdded(decode(e), false); return p ? encode(p) : e; }));
  // 3. The cut itself.
  const gone = cells.map(() => new Set<number>()), extra = cells.map((): C['surfaces'][number][] => []);
  for (const { cell, surface, into } of picked) {
    const s = surfaces[cell][surface], poly = s.r.map(decode) as Polygon;
    let rest: MultiPolygon = [poly], moved = 0;
    const emit = (to: number, m: MultiPolygon) => {
      for (const p of m) {
        const rings = p.map(r => (r as P[]).slice(0, -1).map(([x, y]): P => [Math.round(x), Math.round(y)]));
        if (rings[0].length < 3 || area(rings[0]) < 1) continue;
        // `f` last, as roadVerges.ts writes it: its check compares the text.
        const { f, ...rest } = s;
        extra[to].push({ ...rest, r: rings.filter(r => r.length >= 3).map(encode), p: 1, ...(f ? { f } : {}) } as C['surfaces'][number]); stats.parts++;
      }
    };
    for (const i of into) {
      const [x0, y0, x1, y1] = rects[i], box: Polygon = [[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]];
      const part = polygonClipping.intersection(poly, box), size = areaOf(part);
      if (size < MIN_PART_DM2) continue;
      emit(i, part);
      rest = polygonClipping.difference(rest, box);
      moved += size;
    }
    if (!moved) continue;
    gone[cell].add(surface); stats.cut++; stats.movedM2 += moved / 100;
    emit(cell, rest);
  }
  // 4. A kerb goes with the ground it stands on, or the pavement would end in the air: runs per cell, whole edges.
  const kerbsTo = cells.map((): EncodedLine[] => []), index = new Map(cells.map((c, i) => [c.key, i]));
  const kerbHome = (from: number, x: number, y: number): number => { const inside = (r: DmRect) => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]; if (inside(rects[from])) return from; const i = rects.findIndex(inside); return i < 0 ? from : i; };
  cells.forEach((c, ci) => kerbs[ci]?.forEach(e => {
    const pts = decode(e), b = boxOf(pts), own = rects[ci];
    if (b[0] >= own[0] - OVERHANG_DM && b[1] >= own[1] - OVERHANG_DM && b[2] <= own[2] + OVERHANG_DM && b[3] <= own[3] + OVERHANG_DM) { kerbsTo[ci].push(e); return; }
    let run: P[] = [pts[0]], home = -1, runs = 0;
    const flush = () => { if (run.length > 1) { kerbsTo[home].push(encode(run)); runs++; } };
    for (let i = 1; i < pts.length; i++) {
      const at = kerbHome(ci, (pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2);
      if (at !== home && home >= 0) { flush(); run = [pts[i - 1]]; }
      home = at; run.push(pts[i]);
    }
    flush();
    if (runs > 1 || home !== index.get(c.key)) stats.kerbs++;
  }));
  const out = cells.map((c, i): C => {
    const list = [...surfaces[i].filter((_, k) => !gone[i].has(k)), ...extra[i]];
    const sameKerbs = !c.kerbs || (c.kerbs.length === kerbsTo[i].length && c.kerbs.every((e, k) => e === kerbsTo[i][k]));
    if (sameKerbs && list.length === c.surfaces.length && list.every((s, k) => s === c.surfaces[k])) return c;
    return { ...c, surfaces: list, ...(c.kerbs ? { kerbs: kerbsTo[i] } : {}) };
  });
  stats.movedM2 = Math.round(stats.movedM2);
  return { cells: out, stats };
}
