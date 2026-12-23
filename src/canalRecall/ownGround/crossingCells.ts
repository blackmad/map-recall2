// The zebras the ground renderer draws in a roads-v1 cell, built the way groundCell.ts builds them (its ways, its
// RoadIndex box with the parking islands and crossing strips, the 0.5 m fast raster, its road-marks-v1 nodes),
// without the meshes of the rest of the cell. For the crossing audit (scripts/own-ground/audit-crossings.ts), the
// orthophoto renders (render-crossings.ts) and the named crossing regressions (crossingAudit.test.ts).
import { fromLocal, type GroundStore } from './groundStore.js';
import { prepareWays, resolvePriorSidewalks, type LocalWay } from './streets.js';
import { RoadIndex } from './roadSurfaces.js';
import { buildSurveyMarkings, crossingStripPoints, SegGrid, segDist, wayDirAt, ZEBRA, type CrossingPlanStats, type DrawnCrossing } from './surveyMarkings.js';
import { auditCrossings, AUDIT_CATEGORIES, type AuditCategory, type CrossingFinding, type GroundAt } from './crossingAudit.js';
import type { RoadMark } from './roadMarks.js';
import type { Vec2 } from './surface.js';

/** groundCell.ts ROAD_FAST_PAD_M. */
const PAD = 60;

export interface CellCrossings { key: string; rect: [number, number, number, number]; ways: LocalWay[]; own: Set<number>; marks: readonly RoadMark[]; index: RoadIndex; crossings: DrawnCrossing[]; /** How the crossing candidates of the neighbourhood were planned (absent from the old generator). */ plan?: CrossingPlanStats }

/** `build`: the markings generator (the audit's before run passes the old one). */
export async function cellCrossings(store: GroundStore, key: string, build: typeof buildSurveyMarkings = buildSurveyMarkings, strips = true, evidence = false): Promise<CellCrossings | null> {
  const input = await store.cellInput(key, 0);
  if (!input.roads && !input.roadsAround?.some(r => r?.surfaces.length)) return null;
  const [x0, y0, x1, y1] = input.rect;
  const dropped = new Set<number>(input.dropWays ?? []), seen = new Set<number>(dropped), all: LocalWay[] = [], own = new Set<number>();
  for (const e of [input.osm, ...input.osmAround]) if (e) for (const w of prepareWays(e.ways, input.project)) { if (seen.has(w.id)) continue; seen.add(w.id); all.push(w); }
  for (const w of input.osm?.ways ?? []) if (!dropped.has(w.id)) own.add(w.id);
  const ways = resolvePriorSidewalks(all);
  let rb: [number, number, number, number] = [x0 - PAD, y0 - PAD, x1 + PAD, y1 + PAD];
  for (const w of ways) if (own.has(w.id)) for (const p of w.points) rb = [Math.min(rb[0], p[0] - 10), Math.min(rb[1], p[1] - 10), Math.max(rb[2], p[0] + 10), Math.max(rb[3], p[1] + 10)];
  const index = new RoadIndex([input.roads, ...(input.roadsAround ?? [])], rb);
  const marks = input.marks ?? [];
  index.parkingIslands();
  if (strips) index.crossingStrips(crossingStripPoints(ways, marks));
  index.prepareFast([x0 - PAD, y0 - PAD, x1 + PAD, y1 + PAD]);
  const inCell = (p: Vec2) => p[0] >= x0 && p[0] < x1 && p[1] >= y0 && p[1] < y1;
  const mk = build({ ways, ownsWay: w => own.has(w.id), ownsPoint: inCell, marks, box: [rb[0] - 30, rb[1] - 30, rb[2] + 30, rb[3] + 30], index, height: () => 0, lift: { paint: 0, red: 0 }, ...(evidence && input.evidence ? { evidence: input.evidence } : {}) });
  return { key, rect: [x0, y0, x1, y1], ways, own, marks, index, crossings: mk.crossings, plan: (mk as { plan?: CrossingPlanStats }).plan };
}

/** Exact ground lookup (no fast raster): the h = 0 polygon under the point, its drawn class and mesh. */
export const exactGround = (index: RoadIndex): GroundAt => (x, y) => {
  const k = index.findAll(x, y).find(j => index.records[j].h === 0);
  return k === undefined ? null : { cls: index.drawClass(k), mesh: index.mesh(k) };
};

/**
 * The direction of the nearest carriageway way within 3 m (its chord over ±4 m), for the audit's skew test; where there
 * is none, the nearest cycle path's within 1 m (a zebra across a fietspad runs along the path: lane zebra-munt 2026-10-30).
 */
export function roadDirOf(ways: readonly LocalWay[]): (p: Vec2) => Vec2 | null {
  const grid = new SegGrid<LocalWay>(8), cycles = new SegGrid<LocalWay>(8);
  const isCycle = (w: LocalWay) => w.tags.highway === 'cycleway' || (w.tags.highway === 'path' && w.tags.bicycle === 'designated');
  for (const w of ways) {
    if (w.tags.bridge && w.tags.bridge !== 'no') continue;
    const g = w.section.bands[0]?.kind === 'carriageway' ? grid : isCycle(w) ? cycles : null;
    if (g) for (let i = 0; i + 1 < w.points.length; i++) g.add(w.points[i], w.points[i + 1], w, 3);
  }
  const nearest = (g: SegGrid<LocalWay>, p: Vec2, within: number) => {
    let best: { w: LocalWay; d: number } | null = null;
    for (const s of g.near(p)) { const d = segDist(p, s.a, s.b); if (d <= within && (!best || d < best.d)) best = { w: s.item, d }; }
    return best;
  };
  return p => {
    const best = nearest(grid, p, 3) ?? nearest(cycles, p, 1);
    return best ? wayDirAt(best.w.points, p) : null;
  };
}

export interface CityAudit { cells: number; crossings: number; /** Summed over the cells' neighbourhood plans (a candidate near an edge counts in each cell that plans it). */ plan?: Record<string, number>; counts: Record<AuditCategory, number>; flagged: (CrossingFinding & { key: string; lngLat: [number, number] })[] }

/** How far past a cell's edge its zebras are compared with the neighbours', metres. */
const REACH_M = 40;

/**
 * The crossing audit over the given cells: every cell's drawn zebras (the overlap test sees the neighbours' too,
 * across cell edges), each cell's own measured against its exact polygons.
 */
export async function auditCity(store: GroundStore, keys: readonly string[], opts: { build?: typeof buildSurveyMarkings; strips?: boolean; log?: (line: string) => void } = {}): Promise<CityAudit> {
  // Each cell is built once and kept until the cells round it are built too, column by column: the overlap test looks
  // REACH_M past a cell's edge. Two passes over the city made this the gate's longest unit (1,878 s, 2026-12-11).
  const at = (key: string) => key.split('_').map(Number), wanted = new Set(keys);
  const columns = [...new Set(keys.map(key => at(key)[0]))].sort((a, b) => a - b);
  const held = new Map<string, CellCrossings>(), done = new Map<string, DrawnCrossing[]>(), byKey = new Map<string, Partial<CityAudit>>();
  const out: CityAudit = { cells: 0, crossings: 0, counts: Object.fromEntries(AUDIT_CATEGORIES.map(k => [k, 0])) as Record<AuditCategory, number>, flagged: [] };
  const judge = (key: string, c: CellCrossings) => {
    const [cx, cy] = at(key), [x0, y0, x1, y1] = c.rect, near: DrawnCrossing[] = [];
    for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) for (const e of done.get(`${x}_${y}`) ?? []) {
      if (e.centre[0] > x0 - REACH_M && e.centre[0] < x1 + REACH_M && e.centre[1] > y0 - REACH_M && e.centre[1] < y1 + REACH_M) near.push(e);
    }
    const mine = new Set(c.crossings);
    const r = auditCrossings(near, exactGround(c.index), ZEBRA, x => mine.has(x), roadDirOf(c.ways));
    out.crossings += r.crossings;
    for (const k of AUDIT_CATEGORIES) out.counts[k] += r.counts[k];
    byKey.set(key, { flagged: r.flagged.map(f => ({ ...f, key, lngLat: fromLocal(f.at[0], f.at[1]).map(v => +v.toFixed(6)) as [number, number] })) });
    opts.log?.(`${key} ${r.crossings} ${JSON.stringify(r.counts)}`);
  };
  for (const [i, column] of columns.entries()) {
    for (const key of keys) if (at(key)[0] === column) {
      const c = await cellCrossings(store, key, opts.build, opts.strips ?? true);
      if (!c) continue;
      const [x0, y0, x1, y1] = c.rect;
      // A zebra drawn further out than the next cell's reach would be missed by the cells beyond it.
      const far = c.crossings.find(e => e.centre[0] < x0 - REACH_M || e.centre[0] > x1 + REACH_M || e.centre[1] < y0 - REACH_M || e.centre[1] > y1 + REACH_M);
      if (far) throw new Error(`auditCity: cell ${key} draws a zebra at ${far.centre}, more than ${REACH_M} m outside it`);
      out.cells++;
      if (c.plan) { out.plan ??= {}; for (const [k, v] of Object.entries(c.plan)) out.plan[k] = (out.plan[k] ?? 0) + v; }
      done.set(key, c.crossings);
      if (c.crossings.length) held.set(key, c);
    }
    // A cell of this column waits for the next one, unless that is a gap or the end.
    const next = columns[i + 1] === column + 1 && i + 1 < columns.length;
    for (const [key, c] of [...held]) if (at(key)[0] < column || !next) { judge(key, c); held.delete(key); }
  }
  for (const key of wanted) out.flagged.push(...byKey.get(key)?.flagged ?? []);
  return out;
}
