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
 * Default off; `?runDesign=1`, globalThis.__canalRecallRunDesign = true or RUN_DESIGN=1 turn it on. Off, every draw is
 * byte-identical to before (no seed is returned, so no caller changes its input).
 */
import { mixedHash01 } from './wallFamilies.js';

export const RUN_DESIGN_DEFAULT = false;
/** `?runDesign=0|1`, else globalThis.__canalRecallRunDesign, else RUN_DESIGN=0|1, else RUN_DESIGN_DEFAULT. */
export function runDesignEnabled(search?: string | null, env?: string | null): boolean {
  const g = globalThis as { __canalRecallRunDesign?: boolean };
  if (search === undefined && typeof g.__canalRecallRunDesign === 'boolean') return g.__canalRecallRunDesign;
  let q: string | null = null;
  try { q = search ? new URLSearchParams(search).get('runDesign') : null; } catch { /* malformed */ }
  const v = q ?? env ?? null;
  return v === null || v === '' ? RUN_DESIGN_DEFAULT : v !== '0';
}
let cached: boolean | undefined;
export function runDesignOn(): boolean {
  if (cached !== undefined) return cached;
  const g = globalThis as { __canalRecallRunDesign?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  // The page query outranks the global (as every other look flag); the global outranks RUN_DESIGN and the default.
  const q = (() => { try { return g.location?.search ? new URLSearchParams(g.location.search).get('runDesign') : null; } catch { return null; } })();
  if (q === null && typeof g.__canalRecallRunDesign === 'boolean') return (cached = g.__canalRecallRunDesign);
  return (cached = runDesignEnabled(g.location?.search ?? null, g.process?.env?.RUN_DESIGN ?? null));
}
/** Tests and reports: force the flag (undefined: read it again). */
export const resetRunDesignFlag = (v?: boolean) => { cached = v; };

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
