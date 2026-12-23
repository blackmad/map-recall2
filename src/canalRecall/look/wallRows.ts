/**
 * Rows for wall colour coherence (look/measuredWalls.ts): pands that share a party wall (or stand within a few
 * decimetres of each other along a parallel wall) and were built within ROW_YEAR_GAP years of each other form one row
 * and share a base wall tone. Computed offline (scripts/look/build-wall-rows.ts) into the building-facts tiles' `rows`
 * (pand short id -> row seed), so the runtime needs no neighbour information. Pure: no I/O.
 *
 * BAG outlines of a terrace share their party walls (identical or near-identical edges); OSM-only outlines and
 * redrawn pands drift by a few decimetres, hence the gap tolerance and the overlap length.
 */
export type RowBuilding = { id: string; ring: readonly (readonly number[])[]; year: number | null; /** Wall height (the tiles' `height`); with `eavesBreakM` set, a step larger than that breaks the row. */ heightM?: number };

/** Two walls are one party wall when parallel within maxAngleDeg, at most maxGapM apart and overlapping minOverlapM. */
export const PARTY_WALL = { maxGapM: 0.6, minOverlapM: 2, maxAngleDeg: 10 } as const;
/** BAG years of two neighbours in one row differ by at most this. */
export const ROW_YEAR_GAP = 3;
/**
 * Runs (lane wall-runs-20261211): neighbours whose walls differ in height by more than this are two building campaigns,
 * as street ensembles split them (streetEnsembles.ts DEFAULT_ENSEMBLE_OPTIONS.heightToleranceM).
 */
export const RUN_EAVES_BREAK_M = 1.6;
export type WallRowOptions = {
  /** Break a row where two neighbours' heights differ by more than this (m); absent: no height rule (the old rows). */
  eavesBreakM?: number;
  /** Building id -> design-unit segment seed (Ordekaart): a segment's members form one run, whatever their party walls
   *  and years say, and leave the party-wall rows they would have joined. Absent: no segments (the old rows). */
  segments?: ReadonlyMap<string, string>;
  /** 'override' (default): a segment is its own run and cuts its members out of their party-wall rows. 'join': a
   *  segment's members are joined to each other on top of the party-wall rows (a segment never splits a row). */
  segmentMode?: 'override' | 'join';
};

const KY = 110_540, kxAt = (lat: number) => 111_320 * Math.cos((lat * Math.PI) / 180);

type Edge = { b: number; ax: number; ay: number; bx: number; by: number; ux: number; uy: number; len: number };

/** Index pairs [i, j] (i < j) of buildings that share a party wall. `refLat` fixes the metre projection. */
export function partyWallPairs(buildings: readonly RowBuilding[], refLat = 52.37, opts = PARTY_WALL): [number, number][] {
  const kx = kxAt(refLat), cell = 4, grid = new Map<string, number[]>(), edges: Edge[] = [];
  const cos = Math.cos((opts.maxAngleDeg * Math.PI) / 180);
  buildings.forEach((building, b) => {
    const ring = building.ring;
    for (let i = 0; i + 1 < ring.length; i++) {
      const ax = ring[i][0] * kx, ay = ring[i][1] * KY, bx = ring[i + 1][0] * kx, by = ring[i + 1][1] * KY;
      const len = Math.hypot(bx - ax, by - ay);
      if (len < opts.minOverlapM) continue;
      const e = edges.push({ b, ax, ay, bx, by, ux: (bx - ax) / len, uy: (by - ay) / len, len }) - 1;
      const pad = opts.maxGapM;
      for (let gx = Math.floor((Math.min(ax, bx) - pad) / cell); gx <= Math.floor((Math.max(ax, bx) + pad) / cell); gx++)
        for (let gy = Math.floor((Math.min(ay, by) - pad) / cell); gy <= Math.floor((Math.max(ay, by) + pad) / cell); gy++) {
          const k = `${gx},${gy}`, list = grid.get(k);
          if (list) list.push(e); else grid.set(k, [e]);
        }
    }
  });
  const seen = new Set<string>(), pairs: [number, number][] = [];
  for (const list of grid.values()) for (let p = 0; p < list.length; p++) for (let q = p + 1; q < list.length; q++) {
    const e = edges[list[p]], f = edges[list[q]];
    if (e.b === f.b) continue;
    const i = Math.min(e.b, f.b), j = Math.max(e.b, f.b), key = `${i},${j}`;
    if (seen.has(key)) continue;
    if (Math.abs(e.ux * f.ux + e.uy * f.uy) < cos) continue;
    // f's endpoints in e's frame: along (t) and across (d).
    const t1 = (f.ax - e.ax) * e.ux + (f.ay - e.ay) * e.uy, t2 = (f.bx - e.ax) * e.ux + (f.by - e.ay) * e.uy;
    const d1 = (f.ax - e.ax) * -e.uy + (f.ay - e.ay) * e.ux, d2 = (f.bx - e.ax) * -e.uy + (f.by - e.ay) * e.ux;
    if (Math.abs(d1) > opts.maxGapM || Math.abs(d2) > opts.maxGapM) continue;
    const overlap = Math.min(e.len, Math.max(t1, t2)) - Math.max(0, Math.min(t1, t2));
    if (overlap < opts.minOverlapM) continue;
    seen.add(key); pairs.push([i, j]);
  }
  return pairs;
}

/**
 * Rows: connected components of the party-wall graph whose edges join buildings with known years at most `yearGap`
 * apart. Returns building id -> row seed (the component's smallest id) for components of two or more.
 */
export function wallRows(buildings: readonly RowBuilding[], pairs: readonly (readonly [number, number])[], yearGap = ROW_YEAR_GAP, opts: WallRowOptions = {}): Map<string, string> {
  const parent = buildings.map((_, i) => i);
  const find = (i: number): number => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const eaves = opts.eavesBreakM;
  // Only segments with two or more members among `buildings` take part; a lone member stays free to join a row.
  let seg: Map<string, string> | null = null;
  if (opts.segments) {
    const count = new Map<string, number>();
    for (const b of buildings) { const s = opts.segments.get(b.id); if (s) count.set(s, (count.get(s) ?? 0) + 1); }
    seg = new Map();
    for (const b of buildings) { const s = opts.segments.get(b.id); if (s && count.get(s)! >= 2) seg.set(b.id, s); }
  }
  const join = opts.segmentMode === 'join';
  for (const [i, j] of pairs) {
    if (seg && !join && (seg.has(buildings[i].id) || seg.has(buildings[j].id))) continue;
    const a = buildings[i].year, b = buildings[j].year;
    if (a === null || b === null || Math.abs(a - b) > yearGap) continue;
    const ha = buildings[i].heightM, hb = buildings[j].heightM;
    if (eaves !== undefined && ha !== undefined && hb !== undefined && Number.isFinite(ha) && Number.isFinite(hb) && Math.abs(ha - hb) > eaves) continue;
    const ri = find(i), rj = find(j);
    if (ri !== rj) parent[ri] = rj;
  }
  if (seg && join) {
    const first = new Map<string, number>();
    buildings.forEach((b, i) => {
      const s = seg!.get(b.id);
      if (!s) return;
      const k = first.get(s);
      if (k === undefined) first.set(s, i); else { const ri = find(i), rk = find(k); if (ri !== rk) parent[ri] = rk; }
    });
  }
  const members = new Map<number, string[]>();
  buildings.forEach((b, i) => { const r = find(i); const m = members.get(r); if (m) m.push(b.id); else members.set(r, [b.id]); });
  const out = new Map<string, string>();
  for (const ids of members.values()) {
    if (ids.length < 2) continue;
    const seed = ids.reduce((a, b) => (b < a ? b : a));
    for (const id of ids) out.set(id, seed);
  }
  if (seg && !join) for (const [id, s] of seg) out.set(id, s);
  return out;
}

/** A row seed as the facts tiles carry it: base-36 FNV-1a of the seed id (6-7 characters, same for every member). */
export function rowSeedKey(seedId: string): string {
  let h = 2166136261;
  for (let i = 0; i < seedId.length; i++) { h ^= seedId.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

/** A facts tile's `rows` ([seed, index into Object.keys(buildings), ...][]) as short id -> row seed. */
export function decodeWallRows(buildings: Record<string, unknown>, rows: unknown): Map<string, string> {
  const out = new Map<string, string>();
  if (!Array.isArray(rows)) return out;
  const keys = Object.keys(buildings);
  for (const row of rows) {
    if (!Array.isArray(row) || typeof row[0] !== 'string') continue;
    for (let i = 1; i < row.length; i++) { const k = keys[row[i]]; if (typeof k === 'string') out.set(k, row[0]); }
  }
  return out;
}

/** A facts tile's `runWalls` ({row seed: `#rrggbb[:family index]`}, build-wall-rows.ts, wallFamilies.ts runEvidence) as a
 *  map; empty when absent. */
export function decodeWallRunHexes(runWalls: unknown): Map<string, string> {
  const out = new Map<string, string>();
  if (!runWalls || typeof runWalls !== 'object' || Array.isArray(runWalls)) return out;
  for (const [k, v] of Object.entries(runWalls as Record<string, unknown>)) if (typeof v === 'string' && /^#[0-9a-f]{6}(?::\d)?$/i.test(v)) out.set(k, v);
  return out;
}

/**
 * Runtime multi-part complex wall-colour grouping (feedback e42dc759, Kattenburgerstraat / Marineterrein:
 * "why three different brick colors on this building?" — corner stair tower + two wings).
 *
 * Connected parts of one building complex (sharing a party wall and built in the exact same year) should share
 * a coherent brick/wall colour even when a taller stair tower breaks `RUN_EAVES_BREAK_M` or when the complex is
 * post-1945 (where `wallRows` does not govern `wallHex`). Authored/measured walls are never overwritten and
 * donate their colour to unmeasured parts of the same complex; otherwise the largest footprint wing donates.
 */
export interface ComplexPart {
  id: string;
  ring: readonly (readonly number[])[];
  year: number | null;
  heightM: number;
  style: string;
  wallHex: string;
  wallRun?: string;
  /** True when the wall colour is measured or explicitly authored (never overwritten; preferred donor). */
  authored: boolean;
  /** True when a person read this wall off a photo: never overwritten, but no better a donor than any other part. */
  fixed?: boolean;
  /** True when the part is eligible to participate (not bare/shed/industrial). */
  eligible: boolean;
}

/** Max footprint (m²) of a pre-1945 stair tower / connector bridging same-year wings across an eaves step. */
export const COMPLEX_TOWER_MAX_AREA_M2 = 90;

function ringAreaM2(ring: readonly (readonly number[])[], refLat = 52.37): number {
  const kx = kxAt(refLat);
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    a += (ring[j][0] * kx) * (ring[i][1] * KY) - (ring[i][0] * kx) * (ring[j][1] * KY);
  }
  return Math.abs(a) * 0.5;
}

/**
 * Returns `id -> { wallHex, wallRun? }` overrides for unauthored parts of multi-part complexes so touching
 * same-year parts share one coherent wall colour.
 */
export function unifyComplexWalls(parts: readonly ComplexPart[], refLat = 52.37): Map<string, { wallHex: string; wallRun?: string }> {
  const out = new Map<string, { wallHex: string; wallRun?: string }>();
  if (parts.length < 2) return out;
  const rows: RowBuilding[] = parts.map(p => ({ id: p.id, ring: p.ring, year: p.year, heightM: p.heightM }));
  const pairs = partyWallPairs(rows, refLat);
  if (!pairs.length) return out;
  const areas = parts.map(p => ringAreaM2(p.ring, refLat));
  const parent = parts.map((_, i) => i);
  const find = (i: number): number => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  for (const [i, j] of pairs) {
    const a = parts[i], b = parts[j];
    if (!a.eligible || !b.eligible) continue;
    if (a.style !== b.style) continue;
    if (a.year === null || b.year === null || a.year !== b.year) continue;
    // Post-1945 complexes: all touching same-year parts form one complex regardless of stair-tower height steps.
    // Pre-1945: unify when a small stair tower / core bridges wings across a height step.
    if (a.year < 1945 && Math.min(areas[i], areas[j]) >= COMPLEX_TOWER_MAX_AREA_M2) continue;
    const ri = find(i), rj = find(j);
    if (ri !== rj) parent[ri] = rj;
  }
  const groups = new Map<number, number[]>();
  for (let i = 0; i < parts.length; i++) {
    const r = find(i);
    const list = groups.get(r);
    if (list) list.push(i); else groups.set(r, [i]);
  }
  for (const idxs of groups.values()) {
    if (idxs.length < 2) continue;
    // Prefer an authored/measured member as donor; otherwise the largest footprint wing (tie-broken by smallest id).
    let donor = idxs[0];
    for (let k = 1; k < idxs.length; k++) {
      const idx = idxs[k];
      const da = parts[donor].authored, ia = parts[idx].authored;
      if (ia !== da) { if (ia) donor = idx; continue; }
      if (areas[idx] > areas[donor] + 1e-3 || (Math.abs(areas[idx] - areas[donor]) <= 1e-3 && parts[idx].id < parts[donor].id)) donor = idx;
    }
    const { wallHex, wallRun } = parts[donor];
    for (const idx of idxs) {
      if (idx === donor || parts[idx].authored || parts[idx].fixed) continue;
      if (parts[idx].wallHex !== wallHex || (wallRun && parts[idx].wallRun !== wallRun)) {
        out.set(parts[idx].id, wallRun ? { wallHex, wallRun } : { wallHex });
      }
    }
  }
  return out;
}
