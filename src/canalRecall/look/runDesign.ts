/**
 * One design per run (lane A2, `?runDesign`, 2026-12-12; docs/handoffs/lane-depth-run-design-20261212.md).
 *
 * A builder's terrace is one design: one cornice line, floors that line up. The game drew each generic house's storey
 * height, ground-floor height and roof by its own dice (threeBuildingMesh.ts layout scale, roofMesh.ts planRoof, the
 * crown-group wall extras in facadeExtras.ts), so the first-floor line stepped at every party wall (median 0.2 m,
 * p90 0.5 m on three tiles) and a run drew four or five crowns (scripts/look/run-design-census.ts). The city panoramas
 * show the same runs with continuous floor lines and eaves.
 *
 * With the flag on, a house in a wall run (the facts tiles' `rows`, look/wallRows.ts, stamped as `wallRun` by
 * genericFacades.ts constructionYearEnricher) draws storey scale, ground scale, roof plan and crown extras from the run
 * seed. A house in no run, and a described house (HouseSpec, house-row series or front record, design unit, kit wall,
 * hand-built front, large tier, post-war terrace row) keeps its own draw. Bay width stays per house: real terraces
 * keep their own plot widths and window pitch. The run shares the scale, not the storey count: a member whose wall is
 * a storey taller still rounds to one more storey (facadeLayout.ts layoutWall), at the run's pitch.
 *
 * Default `houses` (owner approved 2026-12-12). `?runDesign=0`, RUN_DESIGN=0 or globalThis.__canalRecallRunDesign = false
 * turn it off entirely; `?runDesign=1` / `true` selects one design per run, `groups` draws design groups inside the run
 * (below). Off, every draw is byte-identical to before (no seed is returned, so no caller changes its input).
 */
import { mixedHash01 } from './wallFamilies.js';

export const RUN_DESIGN_DEFAULT: RunDesignMode = 'houses';
/** 'run' (`?runDesign=1`): one design per run. 'groups' (`?runDesign=groups`): seeded design groups inside a run. */
/** 'houses' (`?runDesign=houses`): each run member its own design, its storey and ground scale the run's times a small per-house factor. */
export type RunDesignMode = 'off' | 'run' | 'groups' | 'houses';
const modeOfValue = (v: string | null | undefined): RunDesignMode | null => v === null || v === undefined || v === '' ? null : v === '0' ? 'off' : v === 'groups' || v === 'houses' ? v : 'run';
const modeOfGlobal = (v: unknown): RunDesignMode | null => v === true ? 'run' : v === false ? 'off' : v === 'groups' || v === 'houses' ? v : null;
/** `?runDesign=0|1|groups|houses`, else globalThis.__canalRecallRunDesign (true, false or 'groups'), else RUN_DESIGN, else the default. */
export function runDesignModeOf(search?: string | null, env?: string | null): RunDesignMode {
  const g = globalThis as { __canalRecallRunDesign?: unknown };
  if (search === undefined && modeOfGlobal(g.__canalRecallRunDesign)) return modeOfGlobal(g.__canalRecallRunDesign)!;
  let q: string | null = null;
  try { q = search ? new URLSearchParams(search).get('runDesign') : null; } catch { /* malformed */ }
  return modeOfValue(q) ?? modeOfValue(env) ?? RUN_DESIGN_DEFAULT;
}
/** Either mode on. */
export function runDesignEnabled(search?: string | null, env?: string | null): boolean { return runDesignModeOf(search, env) !== 'off'; }
let cached: RunDesignMode | undefined;
export function runDesignMode(): RunDesignMode {
  if (cached !== undefined) return cached;
  const g = globalThis as { __canalRecallRunDesign?: unknown; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  // The page query outranks the global (as every other look flag); the global outranks RUN_DESIGN and the default.
  const q = (() => { try { return g.location?.search ? new URLSearchParams(g.location.search).get('runDesign') : null; } catch { return null; } })();
  if (q === null && modeOfGlobal(g.__canalRecallRunDesign)) return (cached = modeOfGlobal(g.__canalRecallRunDesign)!);
  return (cached = runDesignModeOf(g.location?.search ?? null, g.process?.env?.RUN_DESIGN ?? null));
}
export function runDesignOn(): boolean { return runDesignMode() !== 'off'; }
/** Tests and reports: force the flag (true: 'run'; undefined: read it again). */
export const resetRunDesignFlag = (v?: boolean | RunDesignMode) => { cached = v === undefined ? undefined : v === true ? 'run' : v === false ? 'off' : v; };

/** Feature properties that make a house described (its own record or kit decides its design): no run draw. */
const DESCRIBED_PROPS = ['specRecipe', 'houseSpec', 'rowSeries', 'rowFront', 'rowLook', 'designUnit', 'terraceSeed', 'kitWall', 'frontCarrier', 'largeTier'] as const;

/**
 * The run seed a house draws its design from, or null: flag off, no run stamp, or a described house. Read from the
 * decorated feature's properties, so the roof planner (roofMesh.ts) and the mesher (threeBuildingFeatures.ts) agree.
 */
export function runDesignSeedOf(p: Record<string, unknown> | null | undefined): string | null {
  if (!p || !runDesignOn()) return null;
  const run = p.wallRun;
  if (typeof run !== 'string' || !run) return null;
  for (const k of DESCRIBED_PROPS) if (p[k] !== undefined && p[k] !== null && p[k] !== false) return null;
  return `run:${run}`;
}

/** The storey and ground scales a run member draws (the ranges of the per-house dice: 0.93-1.09, 0.92-1.12). */
export function runLayoutScale(runSeed: string, storeyScale = 1): { storey: number; ground: number } {
  return { storey: storeyScale * (0.93 + mixedHash01(runSeed, 'storey:') * 0.16), ground: 0.92 + mixedHash01(runSeed, 'ground:') * 0.2 };
}

/*
 * Design groups (`?runDesign=groups`, lane A2 pass 3, 2026-12-12).
 *
 * Step A (scripts/look/run-design-groups.ts, run-design-group-read.ts) showed that a run's real design groups cannot
 * be read from BAG years, plot widths or the Ordekaart: boundaries from those fields were a real change of design 1 in
 * 10. So a group here is NOT a fact about the street: it is a seeded partition of the run into stretches of plausible
 * length, so the row neither repeats one design for 40 houses (`?runDesign=1`) nor changes at every party wall (off).
 *
 * The partition needs only the pand itself (tile-independent, no neighbour walk): the pand's street axis is estimated
 * from its own footprint (frontAxisDeg) and snapped to GROUP_BEARING_STEP_DEG; its centroid is projected on that axis in
 * city metres; the axis is cut into blocks of GROUP_BLOCK_M (seeded phase per run and axis), and each block into groups
 * whose lengths, in houses of GROUP_HOUSE_M, are drawn per run and block from GROUP_HOUSES (the step C reading of
 * photographed stretches). A pand whose centroid falls in a one-house group is a group of one: it keeps its own dice,
 * byte-identical to the flag off. Neighbours whose axes snap differently (a curve, a corner pand, a footprint whose
 * depth and width are close) fall into different groups; that is accepted.
 *
 * Levels: the run keeps the roof seed (wall tops stay aligned) and the base storey and ground scale; the group draws a
 * small factor on both (GROUP_GROUND_SPREAD, GROUP_STOREY_SPREAD) and its own crown extras; everything else per house.
 */
/**
 * Group lengths drawn, in houses, and their shares. Calibrated so the groups the proxy produces on run pands match the
 * step C reading (about 100 photographed houses on Brederodestraat, Wilhelminastraat, Javastraat, the Kinkerstraat
 * quarter: 25 % of houses in a group of one, 25 % in pairs, 50 % in groups of 3-5, longest 5): the reading's own table
 * (by groups 48/24/18/8/2 %) laid out on the axis made 38 % singles, because a drawn cell does not fall on party walls.
 * Measured on 8413/5385 (scripts/look/run-design-groups.ts --proxy): 27 % / 28 % / 37 % / 8 % in 6+.
 */
export const GROUP_HOUSES: ReadonlyArray<readonly [number, number]> = [[1, 0.25], [2, 0.35], [3, 0.28], [4, 0.12]];
/** Metres per house when a drawn length is laid on the street axis (run members' median front is 8 m, the lower quartile 6 m). */
export const GROUP_HOUSE_M = 7;
/** The partition restarts every block (a seeded phase per run), so finding a pand's group walks at most one block. */
export const GROUP_BLOCK_M = 120;
/** 30, not 15: party-wall neighbours snap alike 89.7 % against 83.7 %; a 15 deg error shortens a cell by 3 % only. */
export const GROUP_BEARING_STEP_DEG = 30;
/** Group factor on the run's ground scale: +-6 % puts the median first-floor step between groups near 0.13 m. */
export const GROUP_GROUND_SPREAD = 0.06;
/** Group factor on the run's storey scale (+-3 %). */
export const GROUP_STOREY_SPREAD = 0.03;
const KX = 111_320 * Math.cos((52.37 * Math.PI) / 180), KY = 110_540;

/**
 * The street axis of a terrace house from its own footprint, degrees in [0, 180): the dominant edge direction (length
 * weighted, modulo 90) and, of its two axes, the one along the plot's shorter extent when the longer is at least `deep`
 * times it, else along the longer. Default deep = 1 (always the shorter side): on 8413/5385 the shorter side is within
 * 15 deg of the direction to a party-wall neighbour for 64 % of members, the longer side for 8 %. Null when degenerate.
 */
export function frontAxisDeg(ring: readonly (readonly number[])[], deep = GROUP_DEEP): number | null {
  let c = 0, s = 0;
  for (let i = 0; i + 1 < ring.length; i++) {
    const dx = (ring[i + 1][0] - ring[i][0]) * KX, dy = (ring[i + 1][1] - ring[i][1]) * KY, len = Math.hypot(dx, dy);
    if (len < 0.2) continue;
    const a = Math.atan2(dy, dx); c += len * Math.cos(4 * a); s += len * Math.sin(4 * a);
  }
  if (Math.hypot(c, s) < 1e-6) return null;
  const t = Math.atan2(s, c) / 4, ux = Math.cos(t), uy = Math.sin(t);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (const [x0, y0] of ring) { const x = x0 * KX, y = y0 * KY, u = x * ux + y * uy, v = -x * uy + y * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
  const eu = u1 - u0, ev = v1 - v0, alongU = Math.max(eu, ev) >= deep * Math.min(eu, ev) ? eu < ev : eu >= ev;
  const deg = ((alongU ? t : t + Math.PI / 2) * 180) / Math.PI;
  return ((deg % 180) + 180) % 180;
}
/** Depth over width from which a plot counts as deep (its street side is the shorter one); 1: always. */
export const GROUP_DEEP = 1;

const ringOf = (geometry: unknown): readonly (readonly number[])[] | null => {
  const g = geometry as { type?: string; coordinates?: unknown } | null;
  if (!g || !Array.isArray(g.coordinates)) return null;
  const ring = g.type === 'Polygon' ? (g.coordinates as number[][][])[0] : g.type === 'MultiPolygon' ? (g.coordinates as number[][][][])[0]?.[0] : null;
  return Array.isArray(ring) && ring.length >= 4 ? ring : null;
};
const drawHouses = (u: number) => { let acc = 0; for (const [n, w] of GROUP_HOUSES) if ((acc += w) > u) return n; return GROUP_HOUSES[GROUP_HOUSES.length - 1][0]; };

/** The design group of a pand of run `runSeed` (geometry in lng/lat), or null when its group is one house. */
export function designGroupOf(runSeed: string, geometry: unknown): string | null {
  const ring = ringOf(geometry), axis = ring ? frontAxisDeg(ring) : null;
  if (!ring || axis === null) return null;
  const snapped = (Math.round(axis / GROUP_BEARING_STEP_DEG) * GROUP_BEARING_STEP_DEG) % 180, r = (snapped * Math.PI) / 180;
  let cx = 0, cy = 0; const n = ring.length - 1;
  for (let i = 0; i < n; i++) { cx += ring[i][0]; cy += ring[i][1]; }
  const along = (cx / n) * KX * Math.cos(r) + (cy / n) * KY * Math.sin(r);
  const key = `${runSeed}|${snapped}`, at = along + mixedHash01(key, 'phase:') * GROUP_BLOCK_M, block = Math.floor(at / GROUP_BLOCK_M);
  let pos = at - block * GROUP_BLOCK_M;
  for (let i = 0; ; i++) {
    const houses = drawHouses(mixedHash01(`${key}|${block}|${i}`, 'len:')), len = houses * GROUP_HOUSE_M;
    if (pos < len || i > 200) return houses === 1 ? null : `${key}|${block}|${i}`;
    pos -= len;
  }
}

/** The run seed (roof, base scale) and group seed (scale factor, crown) a house draws with, or null (own dice). */
export function runDesignOf(p: Record<string, unknown> | null | undefined, geometry: unknown): { run: string; group: string } | null {
  const run = runDesignSeedOf(p);
  if (!run) return null;
  const mode = runDesignMode();
  if (mode === 'houses') return null;
  if (mode !== 'groups') return { run, group: run };
  const group = designGroupOf(run, geometry);
  return group ? { run, group: `group:${group}` } : null;
}

/** A group's factors on the run's storey and ground scale. */
export function groupScaleFactor(groupSeed: string): { storey: number; ground: number } {
  return { storey: 1 + (mixedHash01(groupSeed, 'gstorey:') * 2 - 1) * GROUP_STOREY_SPREAD, ground: 1 + (mixedHash01(groupSeed, 'gground:') * 2 - 1) * GROUP_GROUND_SPREAD };
}

/*
 * Houses (`?runDesign=houses`, lane A2 pass 4, 2026-12-12). Blind reads of `run` and `groups` did not agree; both judges
 * did name today's oversized first-floor jumps (the per-house ground dice 0.92-1.12 allow about 0.7 m between
 * neighbours; the step C reading puts real steps at 0.1-0.3 m). In this mode every run member keeps its own design,
 * crown and roof exactly as with the flag off; only its storey and ground scale become the run's times a per-house
 * factor (GROUP_STOREY_SPREAD, GROUP_GROUND_SPREAD) seeded on the pand.
 */
/** The run seed a house takes its base scale from in `houses` mode, or null (other modes, no run, described). */
export function runHouseSeedOf(p: Record<string, unknown> | null | undefined): string | null {
  return runDesignMode() === 'houses' ? runDesignSeedOf(p) : null;
}
/** The per-house factor on the run's scales in `houses` mode. */
export const houseScaleFactor = (pandId: string) => groupScaleFactor(`house:${pandId}`);

/** Run bands (facadeExtraCore.ts ExtraContext.bandRun, note 85ec8220): on by default; `?runBands=0`, RUN_BANDS=0 or
 *  globalThis.__canalRecallRunBands = false give every house its own band dice and lines again. */
export function runBandsOn(): boolean {
  const g = globalThis as { __canalRecallRunBands?: unknown; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRunBands === 'boolean') return g.__canalRecallRunBands;
  if (/[?&]runBands=(0|false|off)\b/.test(g.location?.search ?? '')) return false;
  return g.process?.env?.RUN_BANDS !== '0';
}
