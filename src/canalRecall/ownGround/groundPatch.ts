// The ground around the rider first (David 2026-12-23, "ground is taking way too long to load").
//
// The ground is built in squares of about a kilometre, and nothing of a square shows until all of it is built: 8 to 14 s
// for a full-detail one on a slow machine, of which the rider sees a few hundred metres. So a full-detail cell that is
// not drawn yet and lies beside the rider first gets a patch: the same build (groundCell.ts buildCell), on the box
// around the rider, with only the features that reach the box. It is drawn until the whole cell is in.
//
// Measured in Node, 2026-12-23 (one worker, nothing beside it): cell -2_2 in the Houthavens 11.8 s whole, 1.5-1.9 s as
// a patch; -2_0 in the Jordaan 1.3-1.7 s. Cropping the box alone (features left whole) still took 7.6 s.
//
// `?groundPatch=0` turns it off; `?groundPatch=N` sets the box's half side in metres.

import type { CellInput } from './groundCell.js';
import type { ParksCell } from './parks.js';
import type { RoadCell } from './roadCells.js';
import type { OsmGroundExtract } from './osmGround.js';
import type { Rect } from './groundStore.js';
import type { Vec2 } from './surface.js';

/** Half side of the box around the rider, metres. */
export const PATCH_HALF_M = 180;
/** A cell gets a patch when the rider is in it or this close to it: past that the box holds only a sliver of it. */
export const PATCH_NEAR_M = 120;
/** Features this far outside the box still count: junctions, kerbs and drapes look at what lies beside them. */
export const PATCH_PAD_M = 30;

/** Half side of the patch, metres (0: off). */
export function groundPatchFlag(search = (globalThis as { location?: { search?: string } }).location?.search ?? ''): number {
  const raw = new URLSearchParams(search).get('groundPatch');
  if (raw == null || raw === '') return PATCH_HALF_M;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 500) : PATCH_HALF_M;
}

/** The part of `cell` within `half` of `at`, or null when the rider is too far from the cell for a useful one. */
export function patchRect(cell: Rect, at: readonly [number, number], half: number): Rect | null {
  if (!(half > 0)) return null;
  const dx = Math.max(cell[0] - at[0], at[0] - cell[2], 0), dy = Math.max(cell[1] - at[1], at[1] - cell[3], 0);
  if (Math.hypot(dx, dy) > Math.min(PATCH_NEAR_M, half * 0.7)) return null;
  return [Math.max(cell[0], at[0] - half), Math.max(cell[1], at[1] - half), Math.min(cell[2], at[0] + half), Math.min(cell[3], at[1] + half)];
}

/** Whether a delta-encoded line (decimetres, parks.ts encodeLine) comes within the box. */
function lineReaches(line: readonly number[] | undefined, box: Rect): boolean {
  if (!line?.length) return false;
  let x = 0, y = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i + 1 < line.length; i += 2) {
    x += line[i]; y += line[i + 1];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x0 <= box[2] * 10 && x1 >= box[0] * 10 && y0 <= box[3] * 10 && y1 >= box[1] * 10;
}

/** The stretches of the shores that come within the box, each with its water's level: the quays of the rest of the cell are not built. */
function shoresIn<W extends { shores: Vec2[][]; shoreLevels?: readonly number[] }>(water: W, box: Rect): W {
  const shores: Vec2[][] = [], levels: number[] = [];
  water.shores.forEach((line, li) => {
    let run: Vec2[] = [];
    const end = () => { if (run.length > 1) { shores.push(run); if (water.shoreLevels) levels.push(water.shoreLevels[li]); } run = []; };
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, ay] = line[i], [bx, by] = line[i + 1];
      if (Math.min(ax, bx) > box[2] || Math.max(ax, bx) < box[0] || Math.min(ay, by) > box[3] || Math.max(ay, by) < box[1]) { end(); continue; }
      if (!run.length) run.push(line[i]);
      run.push(line[i + 1]);
    }
    end();
  });
  return { ...water, shores, ...(water.shoreLevels ? { shoreLevels: levels } : {}) };
}

/** A cell's input cut down to the box: same surface and water, only the bridges, the quays and the surveyed and mapped features that reach it. */
export function patchInput(input: CellInput, rect: Rect): CellInput {
  const box: Rect = [rect[0] - PATCH_PAD_M, rect[1] - PATCH_PAD_M, rect[2] + PATCH_PAD_M, rect[3] + PATCH_PAD_M];
  const reaches = (l: readonly number[] | undefined) => lineReaches(l, box);
  const pointsReach = (g: readonly [number, number][] | undefined) => {
    if (!g?.length) return false;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of g) { const [x, y] = input.project(p); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return x0 <= box[2] && x1 >= box[0] && y0 <= box[3] && y1 >= box[1];
  };
  // The build tells the cell's own data from its neighbours' by identity (RoadIndex): each source is cut once.
  const cut = new Map<object, unknown>();
  const once = <T extends object>(f: (v: T) => T) => (v: T | null | undefined): any => {
    if (!v) return v;
    if (!cut.has(v)) cut.set(v, f(v));
    return cut.get(v);
  };
  const road = once<RoadCell>(r => ({ ...r, surfaces: r.surfaces.filter(s => reaches(s.r[0])), kerbs: r.kerbs.filter(reaches) }));
  const park = once<ParksCell>(p => ({
    ...p, surfaces: p.surfaces.filter(s => reaches(s.r[0])), hedges: p.hedges.filter(h => reaches(h[0])), lines: p.lines.filter(l => reaches(l.g)), points: p.points.filter(q => reaches(q.p)),
  }));
  const areas = once<{ areas: { r: number[][] }[] }>(c => ({ ...c, areas: c.areas.filter(a => reaches(a.r[0])) })) as (v: any) => any;
  const extras = once<NonNullable<CellInput['extras']>>(e => ({ ...e, areas: e.areas.filter(a => reaches(a.r[0])), lines: e.lines.filter(l => reaches(l.g)) }));
  const osm = once<OsmGroundExtract>(o => ({ ...o, ways: o.ways.filter(w => pointsReach(w.g)), areas: o.areas.filter(a => pointsReach(a.rings[0])) }));
  const some = <K extends keyof CellInput>(k: K, f: (v: any) => any): Partial<CellInput> => (input[k] === undefined ? {} : { [k]: Array.isArray(input[k]) ? (input[k] as unknown[]).map(f) : f(input[k]) } as Partial<CellInput>);
  const over = (b: readonly number[]) => b[0] <= box[2] && b[2] >= box[0] && b[1] <= box[3] && b[3] >= box[1];
  const flat = input.flatDecks.map(r => over([Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))]));
  return {
    ...input, rect,
    ...(input.water ? { water: shoresIn(input.water, box) } : {}),
    decks: input.decks.filter(d => over(d.profile.bbox)),
    flatDecks: input.flatDecks.filter((_, k) => flat[k]),
    ...(input.flatDeckMeta ? { flatDeckMeta: input.flatDeckMeta.filter((_, k) => flat[k]) } : {}),
    ...some('osm', osm), ...some('osmAround', osm),
    ...some('roads', road), ...some('roadsAround', road),
    ...some('parks', park), ...some('parksAround', park),
    ...some('courtyards', areas), ...some('courtyardsAround', areas),
    ...some('openGround', areas), ...some('openGroundAround', areas),
    ...some('extras', extras),
    // A cell's survey may have nothing in the box: still surveyed (groundCell.ts `unsurveyed` reads the list's length).
    ...(input.roads?.surfaces.length && !road(input.roads).surfaces.length ? { roads: input.roads } : {}),
  };
}
