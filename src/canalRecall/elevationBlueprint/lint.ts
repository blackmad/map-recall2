/**
 * Structural & Architectural Invariant Linter + Deterministic Auto-Repair for `ElevationBlueprint`.
 * Catches glaring architectural defects in pure math (<1 ms, $0) BEFORE a GLB is ever shipped:
 *   1. `blank-ground`     — plot with 0 doors and 0 windows below groundH
 *   2. `no-door`          — street-facing residential/retail plot with 0 doors
 *   3. `opening-overlap`  — two openings colliding in (t, y) (doors over shop glass, duplicate doors, door hitting window)
 *   4. `off-center-crown` — full-width gable (>=65% span) not flush [0, 1] or near-center gable off 0.50
 *   5. `floating-balcony` — balcony above eavesM - 1.4m or >0.95m away from any window sill
 *   6. `lidar-eaves-drift`— compiled eavesM > 2.0m above 3DBAG LiDAR eavesM
 */
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {expandStoreyRows, resolveOpeningMetres} from './geometry.ts';
import type {BlueprintOpening, BlueprintSeries, ElevationBlueprint} from './types.ts';
import {harmonizeSeriesWindowPlan, requiredCorniceClearance} from './windowPlan.ts';

export interface BlueprintLintFinding {
  plot: number;
  pandId: string;
  code:
    | 'blank-ground'
    | 'no-door'
    | 'opening-overlap'
    | 'off-center-crown'
    | 'floating-balcony'
    | 'lidar-eaves-drift'
    | 'above-eaves-band'
    | 'above-cornice-opening'
    | 'missing-grid-bays'
    | 'edge-clipped-bay'
    | 'sparse-upper-facade'
    | 'merged-tall-row'
    | 'blank-upper-floor'
    | 'perpendicular-exterior-stoop'
    | 'oversized-door'
    | 'tight-cornice-clearance'
    | 'tight-floor-spandrel'
    | 'crammed-extra-floor';
  severity: 'fail' | 'warn';
  message: string;
}

const isDoorKind = (k: string) => k === 'door' || k === 'shop-door' || k === 'residential-door' || k === 'garage';

function liftOvercastBrickHex(hex: string): string | null {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  // Only rescue crushed near-black winter-shadow brick (luma 20..43), preserving true dark brown & charcoal Dutch brick!
  if (luma >= 44 || r - b <= 8 || luma < 20) return null;
  const scale = 50 / luma;
  const clamp255 = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = clamp255(r * scale);
  const ng = clamp255(g * scale);
  const nb = clamp255(b * scale);
  return `#${[nr, ng, nb].map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

export function lintBlueprint(
  bp: ElevationBlueprint,
  factsByPand?: Map<string, BuildingFacts>,
): BlueprintLintFinding[] {
  const findings: BlueprintLintFinding[] = [];
  const seriesById = new Map(bp.series.map(s => [s.id, s]));

  for (let i = 0; i < bp.plots.length; i++) {
    const pl = bp.plots[i];
    const s = seriesById.get(pl.series);
    if (!s) continue;
    const facts = factsByPand?.get(pl.pandId);
    const W = facts?.fronts?.[0]?.widthM ?? 6.5;
    if (s.subFacades && s.subFacades.length >= 2) {
      // Multi-facade split pand: validate each sub-facade's ground openings & upper rows independently
      for (const sf of s.subFacades) {
        const sfW = Math.max(2.2, W * (sf.t1 - sf.t0));
        const sfGroundH = sf.groundHeightM ?? 3.4;
        if (!sf.retail) {
          const gOps = (sf.openings ?? []).filter(o => o.y0 < sfGroundH - 0.15);
          if (gOps.length === 0) {
            findings.push({plot: i + 1, pandId: pl.pandId, code: 'blank-ground', severity: 'fail', message: `sub-facade [${sf.t0}..${sf.t1}] residential ground floor has 0 openings`});
          }
        }
        const sfRows = sf.storeyRows ?? [];
        if (!sfRows.length && sf.eavesM - sfGroundH >= 2.8) {
          findings.push({plot: i + 1, pandId: pl.pandId, code: 'blank-upper-floor', severity: 'fail', message: `sub-facade [${sf.t0}..${sf.t1}] (${sfW.toFixed(1)}m) has 0 upper window rows`});
        }
      }
      continue;
    }
    const eavesM = pl.eavesM ?? s.eavesM;
    const groundH = pl.groundHeightM ?? s.groundHeightM ?? 3.4;

    // 1 & 2. Ground floor presence & door presence
    if (s.retail) {
      const rOps = s.retail.openings ?? [];
      if (rOps.length === 0) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'blank-ground', severity: 'fail', message: 'retail host has 0 openings'});
      }
      if (!rOps.some(o => isDoorKind(o.kind))) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'no-door', severity: 'fail', message: 'retail host has 0 doors'});
      }
    } else {
      const gOps = (s.openings ?? []).filter(o => o.y0 < groundH - 0.15);
      if (gOps.length === 0) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'blank-ground', severity: 'fail', message: 'residential ground floor has 0 doors and 0 windows'});
      } else if (!gOps.some(o => isDoorKind(o.kind))) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'no-door', severity: 'fail', message: 'residential plot has 0 ground-floor doors'});
      }
    }

    // 3. Opening overlaps (in metre space, mirroring geometry.ts retail masking)
    const rowOps = expandStoreyRows(pl.storeyRows ?? s.storeyRows).filter(o => {
      if (!s.retail) return true;
      const ry0 = s.retail.y0 ?? 0, ry1 = s.retail.y1;
      return !(o.y0 < ry1 - 0.15 && o.y1 > ry0);
    });
    const rawOps: BlueprintOpening[] = [
      ...rowOps,
      ...(s.retail
        ? (s.retail.openings ?? []).map(ro => ({
            t0: ro.t0,
            t1: ro.t1,
            tUnits: 'frac' as const,
            y0: ro.y0,
            y1: ro.y1,
            kind: ro.kind === 'residential-door' ? ('door' as const) : ro.kind,
          }))
        : (s.openings ?? [])),
    ];
    const resolved = rawOps.map(o => resolveOpeningMetres(o, W, !!pl.mirror));
    for (let a = 0; a < resolved.length; a++) {
      for (let b = a + 1; b < resolved.length; b++) {
        const A = resolved[a], B = resolved[b];
        const yOv = Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0);
        const tOv = Math.min(A.t1, B.t1) - Math.max(A.t0, B.t0);
        if (yOv > 0.08 && tOv > 0.03) {
          findings.push({
            plot: i + 1,
            pandId: pl.pandId,
            code: 'opening-overlap',
            severity: 'fail',
            message: `${A.kind}[${A.t0.toFixed(2)}..${A.t1.toFixed(2)}] overlaps ${B.kind}[${B.t0.toFixed(2)}..${B.t1.toFixed(2)}] by ${tOv.toFixed(2)}m`,
          });
          break;
        }
      }
    }

    // 4. Off-center full-width / single-crown gables
    const crowns = pl.crowns ?? s.crowns ?? [];
    for (const c of crowns) {
      const t0 = c.t0 ?? 0, t1 = c.t1 ?? 1;
      const span = t1 - t0, mid = (t0 + t1) / 2;
      if (span >= 0.65 && c.kind !== 'dormer' && c.kind !== 'arch-crest' && (t0 > 0.02 || t1 < 0.98)) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'off-center-crown', severity: 'fail', message: `wide crown [${t0}..${t1}] not flush [0..1]`});
      } else if (Math.abs(mid - 0.5) > 0.02 && Math.abs(mid - 0.5) <= (crowns.length === 1 ? 0.18 : 0.08)) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'off-center-crown', severity: 'warn', message: `near-center crown mid=${mid.toFixed(2)} != 0.50`});
      }
    }

    // 5. Floating balconies
    const rows = pl.storeyRows ?? s.storeyRows ?? [];
    for (const b of pl.balconies ?? s.balconies ?? []) {
      const nearRow = rows.some(r => Math.abs(r.y0 - b.floorY) <= 0.95);
      if (b.floorY > eavesM - 1.35 || !nearRow) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'floating-balcony', severity: 'fail', message: `balcony at y=${b.floorY}m not anchored to a storey sill`});
      }
    }

    // 6. 3DBAG LiDAR eaves drift
    const fe = facts?.fronts?.[0]?.eavesM;
    if (fe && eavesM - fe > 2.05) {
      findings.push({plot: i + 1, pandId: pl.pandId, code: 'lidar-eaves-drift', severity: 'warn', message: `eavesM=${eavesM}m exceeds 3DBAG ${fe.toFixed(2)}m by ${(eavesM - fe).toFixed(2)}m`});
    }

    // 7. Above-eaves / above-cornice floating bands & top-floor openings poking through cornice
    const facadeCeiling = s.cornice && s.cornice.style !== 'none' ? Math.min(eavesM, s.cornice.y0) : eavesM;
    for (const b of s.bands ?? []) {
      if (b.y0 >= facadeCeiling - 0.04 || b.y1 > facadeCeiling + 0.02) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'above-eaves-band', severity: 'fail', message: `band [${b.y0}..${b.y1}]m extends above cornice/eaves (${facadeCeiling.toFixed(2)}m)`});
      }
    }
    for (const r of rows) {
      if (r.y1 > facadeCeiling - 0.08) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'above-cornice-opening', severity: 'fail', message: `storeyRow [${r.y0}..${r.y1}]m extends into/above cornice (${facadeCeiling.toFixed(2)}m)`});
      }
      if (r.y1 - r.y0 >= 4.25) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'merged-tall-row', severity: 'fail', message: `storeyRow [${r.y0}..${r.y1}]m (${(r.y1 - r.y0).toFixed(2)}m tall) merges multiple floors`});
      }
      const ws = Array.isArray(r.width) ? r.width : r.bays.map(() => r.width as number);
      for (let k = 0; k < r.bays.length; k++) {
        if (r.bays[k] - ws[k] / 2 < -0.005 || r.bays[k] + ws[k] / 2 > 1.005) {
          findings.push({plot: i + 1, pandId: pl.pandId, code: 'edge-clipped-bay', severity: 'fail', message: `bay t=${r.bays[k]} w=${ws[k]} clips past party edge`});
        }
      }
    }
    if (rows.length >= 2) {
      const counts = rows.map(r => r.bays.length);
      const maxC = Math.max(...counts), minC = Math.min(...counts);
      if (maxC <= 1 && W >= 3.8) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'sparse-upper-facade', severity: 'fail', message: `only ${maxC} bay/floor on ${W.toFixed(1)}m facade`});
      } else if (maxC >= 2 && maxC <= 6 && minC < maxC) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'missing-grid-bays', severity: 'warn', message: `inconsistent storey bay counts ${JSON.stringify(counts)}`});
      }
    }
    // 8. Blank vertical upper-floor voids (>= 2.4m empty wall on 1st, mid, or top floor)
    const sortedRows = [...rows].sort((a, b) => a.y0 - b.y0);
    if (!sortedRows.length && facadeCeiling - groundH >= 2.6) {
      findings.push({plot: i + 1, pandId: pl.pandId, code: 'blank-upper-floor', severity: 'fail', message: `0 upper window rows on ${(facadeCeiling - groundH).toFixed(1)}m wall`});
    } else if (sortedRows.length) {
      if (sortedRows[0].y0 - groundH >= 2.45) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'blank-upper-floor', severity: 'fail', message: `blank 1st floor (${groundH.toFixed(1)}..${sortedRows[0].y0.toFixed(1)}m)`});
      }
      for (let k = 0; k < sortedRows.length - 1; k++) {
        if (sortedRows[k + 1].y0 - sortedRows[k].y1 >= 2.45) {
          findings.push({plot: i + 1, pandId: pl.pandId, code: 'blank-upper-floor', severity: 'fail', message: `blank mid floor (${sortedRows[k].y1.toFixed(1)}..${sortedRows[k + 1].y0.toFixed(1)}m)`});
        }
      }
      const last = sortedRows[sortedRows.length - 1];
      const hasGableCrown = (s.crowns ?? []).some(
        c => c.kind && c.kind !== 'dormer' && c.kind !== 'arch-crest' && c.kind !== 'segmental',
      );
      if (facadeCeiling - last.y1 >= (hasGableCrown ? 3.55 : 2.65)) {
        findings.push({plot: i + 1, pandId: pl.pandId, code: 'blank-upper-floor', severity: 'fail', message: `blank top floor (${last.y1.toFixed(1)}..${facadeCeiling.toFixed(1)}m)`});
      }
      // 8b. Vertical cornice-clearance & inter-floor spandrel checks (windows must never jam into cornice or touch the floor below!)
      const reqTopGap = requiredCorniceClearance(s);
      if (facadeCeiling - last.y1 < reqTopGap - 0.04) {
        findings.push({
          plot: i + 1,
          pandId: pl.pandId,
          code: 'tight-cornice-clearance',
          severity: 'fail',
          message: `top row y1=${last.y1}m leaves only ${(facadeCeiling - last.y1).toFixed(2)}m below cornice/eaves (${facadeCeiling.toFixed(2)}m; need >=${reqTopGap.toFixed(2)}m)`,
        });
      }
      if (s.retail && sortedRows[0].y0 - s.retail.y1 < 0.38) {
        findings.push({
          plot: i + 1,
          pandId: pl.pandId,
          code: 'tight-floor-spandrel',
          severity: 'fail',
          message: `1st floor y0=${sortedRows[0].y0}m too close to retail top ${s.retail.y1}m (${(sortedRows[0].y0 - s.retail.y1).toFixed(2)}m)`,
        });
      } else if (!s.retail && s.openings?.length) {
        const gOps = s.openings.filter(o => o.y0 < sortedRows[0].y0 - 0.05 && o.y1 < sortedRows[0].y1 - 0.25 && o.y1 > 1.35);
        if (gOps.length) {
          const maxGY1 = Math.max(...gOps.map(o => o.y1));
          if (sortedRows[0].y0 - maxGY1 < 0.42) {
            findings.push({
              plot: i + 1,
              pandId: pl.pandId,
              code: 'tight-floor-spandrel',
              severity: 'fail',
              message: `ground openings y1=${maxGY1}m nearly touching 1st floor y0=${sortedRows[0].y0}m (${(sortedRows[0].y0 - maxGY1).toFixed(2)}m)`,
            });
          }
        }
      }
      for (let k = 0; k < sortedRows.length - 1; k++) {
        const uGap = sortedRows[k + 1].y0 - sortedRows[k].y1;
        if (uGap < 0.34) {
          findings.push({
            plot: i + 1,
            pandId: pl.pandId,
            code: 'tight-floor-spandrel',
            severity: 'fail',
            message: `upper rows ${k + 1} & ${k + 2} nearly touching (${uGap.toFixed(2)}m gap)`,
          });
        }
      }
      if (sortedRows.length === 4) {
        const groundTop = s.retail ? s.retail.y1 : groundH;
        const availPerFloor = (facadeCeiling - groundTop) / 4;
        const avgPitch = (sortedRows[3].y0 - sortedRows[0].y0) / 3;
        if (availPerFloor < 2.22 && avgPitch <= 2.22) {
          findings.push({
            plot: i + 1,
            pandId: pl.pandId,
            code: 'crammed-extra-floor',
            severity: 'fail',
            message: `4 upper floors crammed into ${(facadeCeiling - groundTop).toFixed(2)}m (${availPerFloor.toFixed(2)}m/floor, pitch=${avgPitch.toFixed(2)}m)`,
          });
        }
      }
    }

    // 9. Amsterdam stoop & door sanity: exterior raised stoops (>0.45m) must run parallel, and street doors cannot stretch >3.45m without inset stairs
    for (const o of s.openings ?? []) {
      if (o.stoop && o.stoop.flight !== 'inset' && o.stoop.landingH > 0.45 && (!o.stoop.flight || o.stoop.flight === 'front')) {
        findings.push({
          plot: i + 1,
          pandId: pl.pandId,
          code: 'perpendicular-exterior-stoop',
          severity: 'fail',
          message: `exterior raised stoop (h=${o.stoop.landingH.toFixed(2)}m) runs perpendicular ('front') instead of parallel bordestrap`,
        });
      }
      if ((o.kind === 'door' || (o.kind as string) === 'residential-door') && !o.stoop && o.y1 - o.y0 > 3.45) {
        findings.push({
          plot: i + 1,
          pandId: pl.pandId,
          code: 'oversized-door',
          severity: 'fail',
          message: `door [${o.y0}..${o.y1}]m (${(o.y1 - o.y0).toFixed(2)}m tall) without inset/exterior staircase`,
        });
      }
    }
  }

  return findings;
}

/**
 * Deterministic $0 auto-repair fixing blank residential ground floors, missing doors,
 * off-center crowns, and floating balconies directly on an existing `ElevationBlueprint`.
 */
export function autoRepairBlueprint(
  bp: ElevationBlueprint,
  factsByPand?: Map<string, BuildingFacts>,
): number {
  let fixes = 0;
  const seriesById = new Map<string, BlueprintSeries>(bp.series.map(s => [s.id, s]));

  for (let i = 0; i < bp.plots.length; i++) {
    const pl = bp.plots[i];
    const s = seriesById.get(pl.series);
    if (!s) continue;
    const facts = factsByPand?.get(pl.pandId);
    const W = facts?.fronts?.[0]?.widthM ?? 6.5;
    if (s.subFacades && s.subFacades.length >= 2) {
      // Multi-facade split pand: auto-repair each sub-facade independently with its true narrow width!
      s.subFacades.sort((a, b) => a.t0 - b.t0);
      s.subFacades[0].t0 = 0;
      for (let k = 0; k < s.subFacades.length - 1; k++) {
        const mid = +((s.subFacades[k].t1 + s.subFacades[k + 1].t0) / 2).toFixed(3);
        s.subFacades[k].t1 = mid;
        s.subFacades[k + 1].t0 = mid;
      }
      s.subFacades[s.subFacades.length - 1].t1 = 1;
      for (const sf of s.subFacades) {
        const sfW = Math.max(2.2, W * (sf.t1 - sf.t0));
        const pseudoBp: ElevationBlueprint = {
          schemaVersion: 1,
          kind: 'elevation-blueprint',
          face: bp.face,
          street: bp.street,
          stripDate: bp.stripDate,
          series: [{id: 'sf', ...sf}],
          plots: [{pandId: pl.pandId, series: 'sf'}],
        };
        const pseudoFacts = facts
          ? new Map([[pl.pandId, {...facts, fronts: [{...facts.fronts[0], widthM: sfW, eavesM: sf.eavesM}]}]])
          : undefined;
        fixes += autoRepairBlueprint(pseudoBp, pseudoFacts);
        const repaired = pseudoBp.series[0];
        sf.eavesM = repaired.eavesM;
        sf.palette = repaired.palette;
        sf.groundHeightM = repaired.groundHeightM;
        sf.storeyRows = repaired.storeyRows;
        sf.openings = repaired.openings;
        sf.retail = repaired.retail;
        sf.cornice = repaired.cornice;
        sf.crowns = repaired.crowns;
        sf.balconies = repaired.balconies;
        sf.bands = repaired.bands;
      }
      continue;
    }
    const groundH = s.groundHeightM ?? 3.4;
    const sRows = s.storeyRows ?? [];

    // 1. Repair blank residential ground floors, missing residential doors, AND doorless retail hosts
    if (s.retail) {
      const rOps = (s.retail.openings = s.retail.openings ?? []);
      if (rOps.length > 0 && !rOps.some(o => isDoorKind(o.kind))) {
        // Carve a crisp shop-door cleanly from the edge of the widest shop-window
        let bestIdx = -1, bestSpan = 0;
        rOps.forEach((o, idx) => {
          const sp = o.t1 - o.t0;
          if (sp > bestSpan) { bestSpan = sp; bestIdx = idx; }
        });
        if (bestIdx >= 0 && bestSpan >= 0.24) {
          const target = rOps[bestIdx];
          const doorW = +Math.min(0.22, Math.max(0.14, 1.05 / Math.max(4.0, W))).toFixed(3);
          const pierGap = +Math.max(0.03, 0.18 / Math.max(4.0, W)).toFixed(3);
          if (bestSpan >= doorW + pierGap + 0.16) {
            const dt0 = +(target.t1 - doorW).toFixed(3);
            const dt1 = target.t1;
            target.t1 = +(dt0 - pierGap).toFixed(3);
            rOps.push({
              t0: dt0,
              t1: dt1,
              y0: 0,
              y1: +Math.min(s.retail.y1 - 0.18, Math.max(2.35, target.y1)).toFixed(2),
              kind: 'shop-door',
              head: target.head ?? 'flat',
              frameColour: target.frameColour ?? s.retail.puiColour,
              recessM: 0.24,
            });
          } else {
            target.kind = 'shop-door';
            target.y0 = 0;
          }
          fixes++;
        }
      }
    } else {
      s.openings = s.openings ?? [];
      const gOps = s.openings.filter(o => o.y0 < groundH - 0.15);
      if (gOps.length === 0) {
        const refRow = sRows[0];
        const bays = refRow ? refRow.bays : W >= 4.2 ? [0.24, 0.72] : [0.5];
        const ws = refRow
          ? (Array.isArray(refRow.width) ? refRow.width : bays.map(() => refRow.width as number))
          : bays.map(() => (bays.length === 1 ? 0.42 : 0.28));
        bays.forEach((bt, bi) => {
          const bw = Math.min(0.42, ws[bi] ?? 0.22);
          const t0 = +Math.max(0.04, bt - bw / 2).toFixed(3);
          const t1 = +Math.min(0.96, bt + bw / 2).toFixed(3);
          if (bi === 0) {
            s.openings!.push({
              t0,
              t1,
              tUnits: 'frac',
              y0: 0,
              y1: +Math.min(groundH - 0.25, 2.75).toFixed(2),
              kind: 'door',
              head: 'flat',
              doorColour: '#282a28',
              frameColour: s.palette.frame ?? '#ece8df',
              recessM: 0.44,
            });
          } else {
            s.openings!.push({
              t0,
              t1,
              tUnits: 'frac',
              y0: 0.60,
              y1: +Math.min(groundH - 0.18, 2.85).toFixed(2),
              kind: 'window',
              head: refRow?.head ?? 'flat',
              panes: [2, 1],
              transomAt: 0.72,
            });
          }
        });
        fixes++;
      } else if (gOps.length > 0 && !gOps.some(o => isDoorKind(o.kind))) {
        // Promote an outer ground window (prefer lowest y0, or leftmost/rightmost bay) to a recessed front door!
        const sorted = [...gOps].sort((a, b) => a.t0 - b.t0);
        const outer = sorted.length >= 2
          ? (sorted[0].y0 <= sorted[sorted.length - 1].y0 ? sorted[0] : sorted[sorted.length - 1])
          : sorted[0];
        outer.kind = 'door';
        outer.y0 = 0;
        outer.y1 = +Math.min(groundH - 0.22, Math.max(2.45, outer.y1)).toFixed(2);
        outer.head = 'flat';
        outer.doorColour = '#282a28';
        outer.frameColour = s.palette.frame ?? '#ece8df';
        outer.recessM = 0.44;
        fixes++;
      }
    }

    // 4b. Same-year terrace eaves consensus (fixes plots whose eavesM dipped >0.65m below own 3DBAG eaves while same-year neighbor sits at 3DBAG!)
    const fe = facts?.fronts?.[0]?.eavesM;
    const yr = facts?.heights?.builtYear;
    if (fe && yr && fe - s.eavesM > 0.65 && fe - s.eavesM < 2.2) {
      for (const ni of [i - 1, i + 1]) {
        if (ni < 0 || ni >= bp.plots.length) continue;
        const nPl = bp.plots[ni];
        const nS = seriesById.get(nPl.series);
        const nFacts = factsByPand?.get(nPl.pandId);
        const nYr = nFacts?.heights?.builtYear;
        if (nS && nYr && Math.abs(nYr - yr) <= 2 && Math.abs(nS.eavesM - fe) <= 0.45 && nS.eavesM - s.eavesM > 0.65) {
          const dy = +(nS.eavesM - s.eavesM).toFixed(2);
          s.eavesM = nS.eavesM;
          if (s.cornice) {
            s.cornice.y0 = +(s.cornice.y0 + dy).toFixed(2);
            s.cornice.y1 = +(s.cornice.y1 + dy).toFixed(2);
          }
          fixes++;
          break;
        }
      }
    }

    // 1b. Physical stoop & inset-staircase sanity guard:
    //   - Drop hallucinated/crushed exterior stoops (doorH < 2.05m, gh < 3.55m, or post-1860 Oud-West terrace)
    //   - Force all exterior raised stoops (>0.45m) to run PARALLEL to the sidewalk (bordestrap), never perpendicular!
    //   - Convert stretched >3.45m bel-etage doors (with souterrain / raised windows) into authentic INSET perpendicular staircases (portiek),
    //     or cap street-level doors so no house ever renders a 5m Slenderman door!
    const builtYear = facts?.heights?.builtYear ?? (facts?.attributes as any)?.oorspronkelijkbouwjaar;
    const groundWins = (s.openings ?? []).filter(w => w.kind === 'window' && w.y0 < groundH);
    const hasSouterrain = groundWins.some(w => w.y0 <= 0.35 && w.y1 <= 1.25);
    const raisedBelWins = groundWins.filter(w => w.y0 >= 1.15 && w.y1 >= 3.2);
    const normalWins = groundWins.filter(w => w.y0 >= 0.35 && w.y0 < 1.15);
    for (const o of s.openings ?? []) {
      if (o.stoop) {
        const isInset = o.stoop.flight === 'inset';
        const doorH = isInset ? o.y1 - (o.y0 + o.stoop.landingH) : o.y1 - o.y0;
        const impossible = !isInset && (doorH < 2.05 || groundH < 3.55 || (typeof builtYear === 'number' && builtYear >= 1860));
        if (impossible) {
          delete o.stoop;
          o.y0 = 0;
          o.y1 = +Math.min(3.30, groundH - 0.16, Math.max(2.35, o.y1)).toFixed(2);
          fixes++;
        } else if (!isInset) {
          if (o.stoop.landingH > 0.45 && (!o.stoop.flight || o.stoop.flight === 'front')) {
            const midFrac = o.tUnits === 'm' ? (o.t0 + o.t1) / 2 / Math.max(1, W) : (o.t0 + o.t1) / 2;
            o.stoop.flight = midFrac < 0.44 ? 'right' : midFrac > 0.56 ? 'left' : W >= 4.8 ? 'double' : 'right';
            fixes++;
          }
          if ((o.stoop.depthM ?? 0.82) > 0.86) {
            o.stoop.depthM = 0.84;
            fixes++;
          }
          // Align raised bel-etage door + tall glazed bovenlicht fanlight flush with adjacent tall bel-etage salon windows!
          const maxBelTop = raisedBelWins.length ? Math.max(...raisedBelWins.map(w => w.y1)) : 0;
          if (maxBelTop >= o.y0 + 2.85 && maxBelTop <= o.y0 + 3.85 && o.y1 < maxBelTop - 0.12) {
            o.y1 = +maxBelTop.toFixed(2);
            o.fanlight = {h: +Math.max(0.65, o.y1 - (o.y0 + 2.28)).toFixed(2), panes: 2};
            fixes++;
          } else if (o.y1 - o.y0 > 3.85) {
            o.y1 = +(o.y0 + 3.65).toFixed(2);
            fixes++;
          }
        }
      }
      if ((o.kind === 'door' || (o.kind as string) === 'residential-door') && !o.stoop && o.y1 - o.y0 > 3.45) {
        if (o.y0 <= 0.25 && (hasSouterrain || raisedBelWins.length > 0)) {
          // Authentic Amsterdam recessed portiek: perpendicular stone stairs climbing INTO the building to a normal-height raised door!
          const belY0 = raisedBelWins.length ? Math.min(...raisedBelWins.map(w => w.y0)) : 1.35;
          const landingH = +Math.max(0.95, Math.min(1.40, belY0 - 0.15)).toFixed(2);
          o.y0 = 0;
          o.stoop = {landingH, depthM: 0.96, flight: 'inset', rail: 'none'};
          o.recessM = Math.max(o.recessM ?? 0, 0.96);
          o.y1 = +Math.min(o.y1, landingH + 3.15).toFixed(2);
          fixes++;
        } else {
          // Street-level door with no raised bel-etage: cap to sensible tall Dutch door height aligned with ground windows
          const maxWinY1 = normalWins.length ? Math.max(...normalWins.map(w => w.y1)) : 3.25;
          o.y1 = +Math.min(o.y1, Math.min(3.35, Math.max(2.75, maxWinY1))).toFixed(2);
          fixes++;
        }
      }
    }

    // 1c. Awning / retail opening collision guard: no shop window or door may stab upward through an awning!
    if (s.retail) {
      const awnings = [
        ...(s.retail.awning ? [s.retail.awning] : []),
        ...(s.retail.extraAwnings ?? []),
      ];
      for (const awn of awnings) {
        const overlapping = (s.retail.openings ?? []).filter(
          o => o.t1 > awn.t0 + 0.02 && o.t0 < awn.t1 - 0.02 && o.y1 > awn.y - 0.04,
        );
        if (overlapping.length > 0) {
          const maxOpY1 = Math.max(...overlapping.map(o => o.y1));
          const maxAwnY = +(s.retail.y1 - 0.08).toFixed(2);
          if (maxOpY1 + 0.06 <= maxAwnY) {
            awn.y = +(maxOpY1 + 0.06).toFixed(2);
          } else {
            awn.y = Math.max(2.55, maxAwnY);
            for (const o of overlapping) {
              o.y1 = +Math.min(o.y1, awn.y - 0.08).toFixed(2);
            }
          }
          fixes++;
        }
      }
      // De-cramp narrow historic shopfronts (< 5.25m wide) that had 2 pinched doors (<0.92m wide each) jammed together on one side!
      if (W < 5.25 && s.retail.shopStyle !== 'red-light' && (s.retail.openings?.length ?? 0) === 3) {
        const sortedOps = [...s.retail.openings!].sort((a, b) => a.t0 - b.t0);
        const isD = (o: (typeof sortedOps)[number]) => o.kind === 'shop-door' || o.kind === 'residential-door';
        const leftPair = isD(sortedOps[0]) && isD(sortedOps[1]) && sortedOps[2].kind === 'shop-window';
        const rightPair = sortedOps[0].kind === 'shop-window' && isD(sortedOps[1]) && isD(sortedOps[2]);
        if (leftPair || rightPair) {
          const dA = leftPair ? sortedOps[0] : sortedOps[1];
          const dB = leftPair ? sortedOps[1] : sortedOps[2];
          const win = leftPair ? sortedOps[2] : sortedOps[0];
          if ((dA.t1 - dA.t0) * W < 0.94 && (dB.t1 - dB.t0) * W < 0.94) {
            // Replace the 2 pinched 75cm doors with ONE well-proportioned glazed shop door + wider shop window
            if (leftPair) {
              s.retail.openings = [
                {...dB, t0: 0.06, t1: 0.29, kind: 'shop-door'},
                {...win, t0: 0.34, t1: Math.max(0.94, win.t1)},
              ];
            } else {
              s.retail.openings = [
                {...win, t0: Math.min(0.06, win.t0), t1: 0.66},
                {...dA, t0: 0.71, t1: 0.94, kind: 'shop-door'},
              ];
            }
            fixes++;
          }
        }
      }
      // Keep fascia signSlot cleanly at the top of the retail pui (eliminates huge blank dark slabs above low fascias!)
      const ss = s.retail.signSlot;
      if (ss && ss.kind === 'fascia-band' && ss.y0 !== undefined && ss.y1 !== undefined) {
        const maxAwnY = awnings.length ? Math.max(...awnings.map(a => a.y)) : 0;
        const maxY1 = +(s.retail.y1 - 0.06).toFixed(2);
        // Lift sunken fascia bands (e.g. sitting 0.6m+ below retail.y1 on tall 4m Oud-West shopfronts!) up under the cornice beam
        if (ss.y1 < maxY1 - 0.42 && awnings.length === 0) {
          const bandH = Math.min(0.46, Math.max(0.32, ss.y1 - ss.y0));
          ss.y1 = maxY1;
          ss.y0 = +(maxY1 - bandH).toFixed(2);
          fixes++;
        }
        const minY0 = maxAwnY > 0 ? +(maxAwnY + 0.04).toFixed(2) : ss.y0;
        if (ss.y0 < minY0 || ss.y1 > maxY1) {
          ss.y1 = maxY1;
          ss.y0 = +Math.max(minY0, Math.min(ss.y0, maxY1 - 0.34)).toFixed(2);
          if (ss.y1 - ss.y0 < 0.24) ss.y0 = +Math.max(2.4, ss.y1 - 0.28).toFixed(2);
          fixes++;
        }
      }
      // 1d. Retail Rhythm, Margin, Fill & Datum Alignment Solver:
      //     Eliminates pinched sliver shop windows, huge asymmetric blank outer margins (like 25-35% dead wall beside
      //     a tiny door+window island), floating sills, and stair-stepped door vs shop-window lintel heights!
      const rOps = s.retail.openings ?? [];
      const minAwnY = awnings.length ? Math.min(...awnings.map(a => a.y)) : Infinity;
      const signFloorY = ss && ss.kind === 'fascia-band' && ss.y0 !== undefined ? ss.y0 : s.retail.y1 - 0.35;
      const safeShopY1 = +Math.max(2.15, Math.min(s.retail.y1 - 0.24, signFloorY - 0.08, minAwnY - 0.08)).toFixed(2);
      const plinthTop = Math.max(0.28, s.retail.plinthH ?? 0.34);
      const idealWinSill = +Math.min(0.46, plinthTop + 0.06).toFixed(2);
      for (const ro of rOps) {
        if (ro.kind === 'shop-window') {
          if (ro.y0 > Math.max(0.55, plinthTop + 0.16) || ro.y0 < 0.22) {
            ro.y0 = idealWinSill;
            fixes++;
          }
          if (ro.y1 < safeShopY1 - 0.14 || ro.y1 > safeShopY1 + 0.04) {
            ro.y1 = safeShopY1;
            fixes++;
          }
        } else if ((ro.kind === 'shop-door' || ro.kind === 'residential-door') && ro.y1 > safeShopY1 + 0.04) {
          ro.y1 = safeShopY1;
          fixes++;
        }
      }
      // Align all retail door lintels (bovenlicht fanlight top) flush with the shop-window lintel datum!
      if (s.retail.shopStyle !== 'red-light') {
        const shopWins = rOps.filter(o => o.kind === 'shop-window');
        const datumY1 = shopWins.length
          ? +Math.min(safeShopY1, Math.max(...shopWins.map(w => w.y1))).toFixed(2)
          : +Math.min(safeShopY1, 3.25).toFixed(2);
        for (const ro of rOps) {
          if (ro.kind === 'shop-door' || ro.kind === 'residential-door') {
            if (Math.abs(ro.y1 - datumY1) > 0.015 && ro.y1 >= 1.95 && datumY1 <= 3.55) {
              ro.y1 = datumY1;
              fixes++;
            }
          }
        }
      }
      rOps.sort((a, b) => a.t0 - b.t0);
      const glazedCov0 = rOps.reduce((acc, o) => acc + Math.max(0, o.t1 - o.t0), 0);
      // Fill genuine wide interior blank slabs (>= 0.34 span between openings on wider shopfronts)
      if (glazedCov0 < 0.56 && rOps.length >= 2) {
        const interiorGaps: [number, number][] = [];
        for (let k = 0; k < rOps.length - 1; k++) {
          if (rOps[k + 1].t0 - rOps[k].t1 >= 0.34) interiorGaps.push([rOps[k].t1, rOps[k + 1].t0]);
        }
        const refHead = rOps[0]?.head ?? 'flat';
        for (const [g0, g1] of interiorGaps) {
          const span = g1 - g0;
          const nPanes = span * W >= 5.2 ? 2 : 1;
          for (let k = 0; k < nPanes; k++) {
            const p0 = g0 + (span * k) / nPanes + 0.025;
            const p1 = g0 + (span * (k + 1)) / nPanes - 0.025;
            if (p1 - p0 < 0.14) continue;
            rOps.push({
              t0: +p0.toFixed(3),
              t1: +p1.toFixed(3),
              y0: idealWinSill,
              y1: safeShopY1,
              kind: 'shop-window',
              head: refHead,
              frameColour: s.retail.puiColour,
            });
            fixes++;
          }
        }
        rOps.sort((a, b) => a.t0 - b.t0);
      }
      // Horizontal Retail Rhythm & Margin Solver: enforce symmetric structural outer piers (~5-7%),
      // balanced mullions (~3-4.5%), realistic door widths, and generous shop-window fill (>= 74%)!
      if (rOps.length >= 1 && s.retail.shopStyle !== 'red-light' && W >= 2.8) {
        const leftMargin = rOps[0].t0;
        const rightMargin = 1 - rOps[rOps.length - 1].t1;
        const glazedCov = rOps.reduce((acc, o) => acc + Math.max(0, o.t1 - o.t0), 0);
        let maxInteriorGap = 0;
        for (let k = 0; k < rOps.length - 1; k++) {
          maxInteriorGap = Math.max(maxInteriorGap, rOps[k + 1].t0 - rOps[k].t1);
        }
        const hasPinchedWin = rOps.some(o => o.kind === 'shop-window' && (o.t1 - o.t0) * W < 0.95);
        const needsRhythmPack =
          leftMargin > 0.105 ||
          rightMargin > 0.105 ||
          Math.abs(leftMargin - rightMargin) > 0.075 ||
          glazedCov < 0.72 ||
          maxInteriorGap > 0.095 ||
          hasPinchedWin;
        if (needsRhythmPack) {
          const marginT = Math.max(0.045, Math.min(0.075, 0.24 / W));
          const pierT = Math.max(0.025, Math.min(0.045, 0.16 / W));
          const usableT = 1 - 2 * marginT - pierT * (rOps.length - 1);
          const isDoorOp = (o: (typeof rOps)[number]) => o.kind === 'shop-door' || o.kind === 'residential-door';
          const winOps = rOps.filter(o => !isDoorOp(o));
          const doorOps = rOps.filter(isDoorOp);
          if (usableT > 0.35) {
            const widthsT = new Array<number>(rOps.length).fill(0);
            if (winOps.length > 0) {
              // Allocate realistic human widths to doors (0.95..1.30m single, or up to 1.75m if already wide double door)
              let totalDoorT = 0;
              const maxDoorShare = Math.min(0.48, doorOps.length * 0.34);
              for (let k = 0; k < rOps.length; k++) {
                if (!isDoorOp(rOps[k])) continue;
                const curM = Math.max(0.5, (rOps[k].t1 - rOps[k].t0) * W);
                const targetM = curM >= 1.48 ? Math.min(1.75, curM) : Math.max(0.94, Math.min(1.26, curM));
                widthsT[k] = targetM / W;
                totalDoorT += widthsT[k];
              }
              if (totalDoorT > usableT * maxDoorShare && totalDoorT > 0) {
                const scale = (usableT * maxDoorShare) / totalDoorT;
                for (let k = 0; k < rOps.length; k++) {
                  if (isDoorOp(rOps[k])) widthsT[k] *= scale;
                }
                totalDoorT = usableT * maxDoorShare;
              }
              // Distribute all remaining horizontal span across shop windows proportionally (with a minimum floor so no sliver windows survive!)
              const availWinT = Math.max(0.18, usableT - totalDoorT);
              const rawWinWeights = rOps.map(o => (isDoorOp(o) ? 0 : Math.max(0.22, o.t1 - o.t0)));
              const sumW = rawWinWeights.reduce((a, b) => a + b, 0) || 1;
              for (let k = 0; k < rOps.length; k++) {
                if (!isDoorOp(rOps[k])) widthsT[k] = availWinT * (rawWinWeights[k] / sumW);
              }
            } else {
              // Door-only shopfront: distribute cleanly across usable span
              const eachT = usableT / rOps.length;
              for (let k = 0; k < rOps.length; k++) widthsT[k] = eachT;
            }
            let curT = marginT;
            for (let k = 0; k < rOps.length; k++) {
              const t0 = +curT.toFixed(3);
              const t1 = +Math.min(1 - marginT, curT + widthsT[k]).toFixed(3);
              rOps[k].t0 = t0;
              rOps[k].t1 = t1;
              curT += widthsT[k] + pierT;
            }
            fixes++;
          }
        }
      }
    }

    // 4. Strip floating bands above cornice/eaves & run holistic Vertical Storey-Stack + Horizontal Bay-Lattice Solver!
    const facadeCeiling = s.cornice && s.cornice.style !== 'none' ? Math.min(s.eavesM, s.cornice.y0) : s.eavesM;
    // 4c. Impossible Hobbit-floor pitch guard (< 1.80m floor-to-floor on >= 3 upper rows -> drop 1 extra floor; preserves 2.0m 17th-c Dutch warehouses!)
    if (s.storeyRows && s.storeyRows.length >= 3) {
      const upperSpan = facadeCeiling - (s.groundHeightM ?? groundH);
      const avgPitch = upperSpan / s.storeyRows.length;
      if (avgPitch < 1.80) {
        const nextN = Math.max(2, Math.floor(upperSpan / 2.05));
        const ref = s.storeyRows[0];
        const ghNow = s.groundHeightM ?? groundH;
        const slotH = (facadeCeiling - (ghNow + 0.25)) / nextN;
        let cy = ghNow + 0.25;
        s.storeyRows = Array.from({length: nextN}, (_, fi) => {
          const winH = Math.min(slotH * 0.72, fi === nextN - 1 ? 1.85 : 2.15);
          const pad = Math.max(0.12, (slotH - winH) / 2);
          const row = {
            ...ref,
            y0: +(cy + pad).toFixed(2),
            y1: +Math.min(facadeCeiling - 0.08, cy + pad + winH).toFixed(2),
            bays: [...ref.bays],
            ...(ref.panes ? {panes: [ref.panes[0], ref.panes[1]] as [number, number]} : {}),
          };
          cy += slotH;
          return row;
        });
        fixes++;
      }
    }
    if (s.bands?.length) {
      const before = s.bands.length;
      s.bands = s.bands.filter(b => b.y0 < facadeCeiling - 0.04 && b.y1 <= facadeCeiling + 0.02);
      if (s.bands.length < before) fixes++;
    }
    fixes += harmonizeSeriesWindowPlan(s, W);

    // 2. Repair off-center full-width / single-crown gables (shifting attic openings by same dt!)
    const crowns = s.crowns ?? [];
    const CANAL_FULL_GABLES = new Set(['neck', 'bell', 'stepped', 'spout']);
    for (const c of crowns) {
      const t0 = c.t0 ?? 0, t1 = c.t1 ?? 1;
      const span = t1 - t0, mid = (t0 + t1) / 2;
      const isPre1870 = typeof builtYear === 'number' && builtYear < 1870;
      const isSingleCanalGable =
        crowns.length === 1 &&
        W <= 8.5 &&
        !!c.kind &&
        CANAL_FULL_GABLES.has(c.kind) &&
        (span >= 0.48 || (isPre1870 && span >= 0.35));
      if ((isSingleCanalGable || (span >= 0.65 && c.kind !== 'dormer' && c.kind !== 'arch-crest')) && (t0 > 0.02 || t1 < 0.98)) {
        c.t0 = 0;
        c.t1 = 1;
        if (isSingleCanalGable) c.breaksCornice = true;
        fixes++;
      } else if (Math.abs(mid - 0.5) > 0.02 && Math.abs(mid - 0.5) <= (crowns.length === 1 ? 0.18 : 0.08)) {
        const nt0 = +Math.max(0, 0.5 - span / 2).toFixed(3);
        const nt1 = +Math.min(1, 0.5 + span / 2).toFixed(3);
        const dt = (nt0 + nt1) / 2 - mid;
        c.t0 = nt0;
        c.t1 = nt1;
        for (const co of c.openings ?? []) {
          if (co.tUnits === 'frac' || co.tUnits === undefined) {
            co.t0 = +Math.max(0.01, Math.min(0.99, co.t0 + dt)).toFixed(3);
            co.t1 = +Math.max(0.01, Math.min(0.99, co.t1 + dt)).toFixed(3);
          }
        }
        fixes++;
      }
      // 2b. Refined Amsterdam dormer proportion guard: single-window roof dormers shouldn't bloat > 1.60m wide!
      if (c.kind === 'dormer' && !c.wideAttic && (c.openings?.length ?? 0) <= 1 && W >= 4.2) {
        const curSpan = (c.t1 ?? 0.67) - (c.t0 ?? 0.33);
        const maxDormerFrac = +Math.min(0.28, 1.50 / W).toFixed(3);
        if (curSpan > maxDormerFrac + 0.02) {
          const midD = ((c.t0 ?? 0.33) + (c.t1 ?? 0.67)) / 2;
          c.t0 = +Math.max(0.05, midD - maxDormerFrac / 2).toFixed(3);
          c.t1 = +Math.min(0.95, midD + maxDormerFrac / 2).toFixed(3);
          if (c.openings?.[0]) {
            const ao = c.openings[0];
            const aw = Math.min(ao.t1 - ao.t0, maxDormerFrac * 0.56);
            ao.t0 = +(midD - aw / 2).toFixed(3);
            ao.t1 = +(midD + aw / 2).toFixed(3);
          }
          fixes++;
        }
      }
    }

    // 5c. Window-frame, wide-bay arch, band-dedup, and sandstone-trim hygiene:
    //   - Vivid shutter hues (e.g. bright red warehouse shutters) must NEVER bleed onto window glazing bars!
    //   - Wide tripartite/balcony bays (width >= 0.30 of facade) use crisp flat lintels, never bulging mushroom arches!
    //   - Deduplicate stacked horizontal bands within 0.65m vertically (prevents ugly double-dash artifacts on piers!)
    //   - Propagate Dutch sandstone jack-blocks / keystones cleanly from upper rows to ground-floor residential windows/doors!
    if (s.bands && s.bands.length >= 2) {
      const sortedB = [...s.bands].sort((a, b) => a.y0 - b.y0);
      const dedupedB: typeof sortedB = [];
      for (const b of sortedB) {
        const ym = (b.y0 + b.y1) / 2;
        if (dedupedB.length && ym - (dedupedB[dedupedB.length - 1].y0 + dedupedB[dedupedB.length - 1].y1) / 2 < 0.65) {
          fixes++;
          continue;
        }
        dedupedB.push(b);
      }
      if (dedupedB.length !== s.bands.length) s.bands = dedupedB;
    }
    const upperBlockSurround = (s.storeyRows ?? []).find(
      r => r.surround && (r.surround.kind === 'jack-blocks' || r.surround.kind === 'keystone' || (r.surround.kind as string) === 'keystones'),
    )?.surround;
    if (upperBlockSurround?.kind === 'jack-blocks' && s.bands?.length) {
      // Remove misplaced mid-window horizontal stripes on jack-blocks facades so the sandstone keystones & corner blocks read cleanly!
      const rows = s.storeyRows ?? [];
      const keptB = s.bands.filter(b => {
        const ym = (b.y0 + b.y1) / 2;
        return !rows.some(r => ym > r.y0 + 0.22 && ym < r.y1 - 0.15);
      });
      if (keptB.length !== s.bands.length) {
        s.bands = keptB;
        fixes++;
      }
    }
    if (upperBlockSurround && !s.retail && s.openings?.length) {
      for (const o of s.openings) {
        if ((o.kind === 'window' && o.y1 > 1.45) || o.kind === 'door') {
          if (!o.surround || o.surround.kind === 'none') {
            o.surround = {...upperBlockSurround};
            fixes++;
          }
        }
      }
    }
    for (const r of s.storeyRows ?? []) {
      if (r.shutters && r.frameColour && /^#[0-9a-fA-F]{6}$/.test(r.frameColour)) {
        const n = parseInt(r.frameColour.slice(1), 16);
        const R = (n >> 16) & 255, G = (n >> 8) & 255, B = n & 255;
        if (Math.max(R, G, B) - Math.min(R, G, B) > 65) {
          r.frameColour = s.palette.frame ?? '#26282a';
          fixes++;
        }
      }
      if (r.head === 'segmental' || r.head === 'round') {
        const ws = Array.isArray(r.width) ? r.width : r.bays.map(() => r.width as number);
        const wideIdxs = ws.map((w, bi) => (w >= 0.30 ? bi : -1)).filter(bi => bi >= 0);
        // Wide tripartite bays (w >= 0.30) with brick archRing become shallow graceful 'relieving' brick arches
        // (ontlastingsbogen — e.g. Da Costakade 59, 63!), never tall mushroom humps and never stripped flat!
        const wideTarget = r.archRing ? 'relieving' : 'flat';
        if (wideIdxs.length === ws.length) {
          r.head = wideTarget;
          fixes++;
        } else if (wideIdxs.length > 0) {
          r.bayHead = {...(r.bayHead ?? {})};
          for (const bi of wideIdxs) {
            if (r.bayHead[bi] !== wideTarget) {
              r.bayHead[bi] = wideTarget;
              fixes++;
            }
          }
        }
      }
    }

    // 6. Gentle winter-overcast warm brick exposure lift (only red/brown brick with luma < 72, preserving hue)
    if ((s.palette.wallMaterial === 'brick' || !s.palette.wallMaterial) && s.palette.wall) {
      const lifted = liftOvercastBrickHex(s.palette.wall);
      if (lifted) {
        if (s.palette.groundWall && s.palette.groundWall.toLowerCase() === s.palette.wall.toLowerCase()) {
          s.palette.groundWall = lifted;
        }
        s.palette.wall = lifted;
        fixes++;
      }
    }

    // 7. Resolve opening overlaps directly in blueprint JSON (doors take priority; trim windows cleanly with 16cm pier gap)
    // First, keep 1st-floor storeyRows cleanly above ground-floor openings with real structural masonry spandrel (>= 0.48m)!
    if (!s.retail && s.storeyRows?.length && s.openings?.length) {
      const sortedR = [...s.storeyRows].sort((a, b) => a.y0 - b.y0);
      const r0 = sortedR[0];
      const groundOps = s.openings.filter(o => o.y0 < r0.y0 - 0.05 && o.y1 < r0.y1 - 0.25 && o.y1 > 1.35);
      if (groundOps.length) {
        const maxGroundY1 = Math.max(...groundOps.map(o => o.y1));
        if (r0.y0 < maxGroundY1 + 0.46 && r0.y1 > maxGroundY1 + 1.45) {
          r0.y0 = +(maxGroundY1 + 0.48).toFixed(2);
          fixes++;
        }
      }
    }
    const pierFrac = +(0.16 / Math.max(3.0, W)).toFixed(3);
    const minWinFrac = +(0.42 / Math.max(3.0, W)).toFixed(3);
    if (s.retail && (s.retail.openings?.length ?? 0) > 1) {
      const orig = s.retail.openings!;
      const ordered = [
        ...orig.filter(o => isDoorKind(o.kind)).sort((a, b) => (b.t1 - b.t0) - (a.t1 - a.t0)),
        ...orig.filter(o => !isDoorKind(o.kind)).sort((a, b) => (b.t1 - b.t0) - (a.t1 - a.t0)),
      ];
      const kept: typeof orig = [];
      let changed = false;
      for (const cand of ordered) {
        let cur = {...cand};
        let drop = false;
        for (const ex of kept) {
          const yOv = Math.min(cur.y1, ex.y1) - Math.max(cur.y0, ex.y0);
          if (yOv <= 0.08) continue;
          const tOv = Math.min(cur.t1, ex.t1) - Math.max(cur.t0, ex.t0);
          if (tOv <= 0.0005) continue;
          changed = true;
          if (isDoorKind(cur.kind) && isDoorKind(ex.kind)) {
            drop = true;
            break;
          }
          const curMid = (cur.t0 + cur.t1) / 2, exMid = (ex.t0 + ex.t1) / 2;
          if (curMid >= exMid) cur.t0 = +Math.max(cur.t0, ex.t1 + pierFrac).toFixed(3);
          else cur.t1 = +Math.min(cur.t1, ex.t0 - pierFrac).toFixed(3);
          if (cur.t1 - cur.t0 < minWinFrac) {
            drop = true;
            break;
          }
        }
        if (!drop) kept.push(cur);
      }
      if (changed) {
        kept.sort((a, b) => a.t0 - b.t0);
        s.retail.openings = kept;
        fixes++;
      }
    } else if (!s.retail && (s.openings?.length ?? 0) > 0) {
      const orig = s.openings!;
      const rowFracs = expandStoreyRows(s.storeyRows).map(o => ({t0: o.t0, t1: o.t1, y0: o.y0, y1: o.y1}));
      const ordered = [
        ...orig.filter(o => isDoorKind(o.kind)).sort((a, b) => (b.t1 - b.t0) - (a.t1 - a.t0)),
        ...orig.filter(o => !isDoorKind(o.kind)).sort((a, b) => (b.t1 - b.t0) - (a.t1 - a.t0)),
      ];
      const kept: typeof orig = [];
      let changed = false;
      for (const cand of ordered) {
        if (cand.tUnits === 'm') {
          kept.push(cand);
          continue;
        }
        let cur = {...cand};
        let drop = false;
        // Check against already-kept openings
        for (const ex of kept) {
          if (ex.tUnits === 'm') continue;
          const yOv = Math.min(cur.y1, ex.y1) - Math.max(cur.y0, ex.y0);
          if (yOv <= 0.08) continue;
          const tOv = Math.min(cur.t1, ex.t1) - Math.max(cur.t0, ex.t0);
          if (tOv <= 0.0005) continue;
          changed = true;
          if (isDoorKind(cur.kind) && isDoorKind(ex.kind)) {
            drop = true;
            break;
          }
          const curMid = (cur.t0 + cur.t1) / 2, exMid = (ex.t0 + ex.t1) / 2;
          if (curMid >= exMid) cur.t0 = +Math.max(cur.t0, ex.t1 + pierFrac).toFixed(3);
          else cur.t1 = +Math.min(cur.t1, ex.t0 - pierFrac).toFixed(3);
          if (cur.t1 - cur.t0 < minWinFrac) {
            drop = true;
            break;
          }
        }
        // Also ensure individual openings don't collide with storeyRows vertically (e.g. tall ground window hitting row 0)
        if (!drop) {
          for (const r of rowFracs) {
            const yOv = Math.min(cur.y1, r.y1) - Math.max(cur.y0, r.y0);
            const tOv = Math.min(cur.t1, r.t1) - Math.max(cur.t0, r.t0);
            if (yOv > 0.08 && tOv > 0.005) {
              changed = true;
              if (cur.y0 < r.y0 - 0.5) {
                cur.y1 = +Math.max(cur.y0 + 1.0, r.y0 - 0.14).toFixed(2);
              } else {
                drop = true;
                break;
              }
            }
          }
        }
        if (!drop) kept.push(cur);
      }
      if (changed) {
        kept.sort((a, b) => a.t0 - b.t0);
        s.openings = kept;
        fixes++;
      }

      // 7b. Normalize freakishly tiny/high residential ground windows (e.g. 0.5m bathroom slits next to full doors)
      if (W >= 3.5 && s.openings?.length) {
        const ghNow = s.groundHeightM ?? groundH;
        const gOps = s.openings.filter(o => o.y0 < ghNow - 0.15 && o.tUnits !== 'm').sort((a, b) => a.t0 - b.t0);
        const refRow = s.storeyRows?.[0];
        const upperW = refRow
          ? (Array.isArray(refRow.width) ? refRow.width[0] : (refRow.width as number))
          : 0.22;
        const targetWinFrac = +Math.min(0.3, Math.max(upperW, 1.05 / W)).toFixed(3);
        const maxDoorTop = Math.max(2.65, ...gOps.map(o => o.y1));
        const hasRaisedBelEtage = gOps.some(o => o.kind === 'door' && (o.stoop?.landingH ?? 0) > 0.75 && o.stoop?.flight !== 'inset')
          || gOps.some(o => o.kind === 'window' && o.y0 < 0.35 && o.y1 < 1.25);
        for (let gi = 0; gi < gOps.length; gi++) {
          const o = gOps[gi];
          if (o.kind !== 'window') continue;
          const wm = (o.t1 - o.t0) * W;
          const hm = o.y1 - o.y0;
          if (!hasRaisedBelEtage && o.y0 > 1.05 && hm < 1.75) {
            // Classic street-level Oud-West ground parlour windows sit ~0.65m above street level aligned with door fanlight top!
            o.y0 = 0.65;
            o.y1 = +Math.min(ghNow - 0.22, Math.max(o.y1, maxDoorTop - 0.08)).toFixed(2);
            fixes++;
          }
          if (wm < 0.72) {
            const mid = (o.t0 + o.t1) / 2;
            const leftBound = gi > 0 ? gOps[gi - 1].t1 + pierFrac : 0.04;
            const rightBound = gi + 1 < gOps.length ? gOps[gi + 1].t0 - pierFrac : 0.96;
            const avail = rightBound - leftBound;
            if (avail > o.t1 - o.t0 + 0.04) {
              const nw = Math.min(targetWinFrac, avail);
              let nt0 = mid - nw / 2, nt1 = mid + nw / 2;
              if (nt0 < leftBound) { nt0 = leftBound; nt1 = nt0 + nw; }
              if (nt1 > rightBound) { nt1 = rightBound; nt0 = nt1 - nw; }
              o.t0 = +nt0.toFixed(3);
              o.t1 = +nt1.toFixed(3);
              fixes++;
            }
          }
        }
      }
    }

    // 8. Drop floating balconies not anchored to a (post-repair) storey sill
    const finalRows = s.storeyRows ?? [];
    if (s.balconies?.length && finalRows.length) {
      const before = s.balconies.length;
      s.balconies = s.balconies.filter(
        b => b.floorY <= s.eavesM - 1.35 && finalRows.some(r => Math.abs(r.y0 - b.floorY) <= 0.95),
      );
      if (s.balconies.length < before) fixes++;
    }
  }

  // 9. Holistic Same-Era Terrace Coherence Solver:
  // When 2+ adjacent houses share builder year (±2y), similar width (±0.85m), similar eaves (±0.75m),
  // identical upper floor & bay count, identical crown kind, and similar brick/stucco family,
  // unify their shared upper architectural chassis (roof ridge height, cornice, dormer size,
  // brick shade, speklagen bands, and window row heights) while preserving per-house ground floors!
  if (factsByPand) fixes += harmonizeTerraceCoherence(bp, factsByPand);
  return fixes;
}

function hexToRgbTuple(hex?: string): [number, number, number] | null {
  if (!hex) return null;
  const h = hex.replace('#', '');
  if (h.length !== 6) return null;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbMaxDiff(a?: string, b?: string): number {
  const ra = hexToRgbTuple(a), rb = hexToRgbTuple(b);
  if (!ra || !rb) return 999;
  return Math.max(Math.abs(ra[0] - rb[0]), Math.abs(ra[1] - rb[1]), Math.abs(ra[2] - rb[2]));
}

function medianNum(vals: number[]): number {
  const s = [...vals].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function harmonizeTerraceCoherence(bp: ElevationBlueprint, factsByPand: Map<string, BuildingFacts>): number {
  const byId = new Map<string, BlueprintSeries>(bp.series.map(s => [s.id, s]));
  const items = bp.plots.map((pl, idx) => {
    const s = byId.get(pl.series);
    const f = factsByPand.get(pl.pandId);
    const year =
      ((f?.attributes as Record<string, unknown> | undefined)?.oorspronkelijkbouwjaar as number | undefined) ??
      ((f?.heights as Record<string, unknown> | undefined)?.builtYear as number | undefined);
    const w = f?.fronts?.[0]?.widthM ?? 5.5;
    return {idx, pl, s, year, w};
  });

  const canJoin = (a: (typeof items)[number], b: (typeof items)[number]): boolean => {
    if (!a.s || !b.s || a.s === b.s) return false;
    if (a.s.subFacades?.length || b.s.subFacades?.length) return false;
    if (typeof a.year !== 'number' || typeof b.year !== 'number' || Math.abs(a.year - b.year) > 2) return false;
    if (Math.abs(a.w - b.w) > 0.85) return false;
    if (Math.abs(a.s.eavesM - b.s.eavesM) > 0.38) return false;
    if (Math.abs((a.s.groundHeightM ?? 3.4) - (b.s.groundHeightM ?? 3.4)) > 0.45) return false;
    const ra = a.s.storeyRows ?? [], rb = b.s.storeyRows ?? [];
    if (ra.length < 2 || ra.length !== rb.length) return false;
    if ((ra[0]?.bays?.length ?? 0) !== (rb[0]?.bays?.length ?? 0)) return false;
    const ca = a.s.crowns ?? [], cb = b.s.crowns ?? [];
    if (ca.length !== cb.length) return false;
    if (ca.length > 0 && ca[0].kind !== cb[0].kind) return false;
    const ma = a.s.palette.wallMaterial ?? 'brick', mb = b.s.palette.wallMaterial ?? 'brick';
    if (ma !== mb) return false;
    if (rgbMaxDiff(a.s.palette.wall, b.s.palette.wall) > 38) return false;
    const caRgb = hexToRgbTuple(a.s.palette.wall), cbRgb = hexToRgbTuple(b.s.palette.wall);
    if (caRgb && cbRgb && Math.abs((caRgb[0] - caRgb[2]) - (cbRgb[0] - cbRgb[2])) > 18) return false;
    return true;
  };

  let fixes = 0;
  let i = 0;
  while (i < items.length) {
    let j = i;
    while (j + 1 < items.length && canJoin(items[j], items[j + 1])) j++;
    const cluster = items.slice(i, j + 1);
    i = j + 1;
    if (cluster.length < 2) continue;

    const seriesList = cluster.map(c => c.s!);
    const medEaves = +medianNum(seriesList.map(s => s.eavesM)).toFixed(2);
    // Median brick color (pick the member closest to median RGB so we keep a real valid hex)
    const rgbs = seriesList.map(s => hexToRgbTuple(s.palette.wall)).filter((x): x is [number, number, number] => !!x);
    let medWallHex = seriesList[0].palette.wall;
    if (rgbs.length) {
      const mr = medianNum(rgbs.map(r => r[0]));
      const mg = medianNum(rgbs.map(r => r[1]));
      const mb = medianNum(rgbs.map(r => r[2]));
      medWallHex = `#${mr.toString(16).padStart(2, '0')}${mg.toString(16).padStart(2, '0')}${mb.toString(16).padStart(2, '0')}`;
    }

    // Median roof height & form (eliminates noisy 3DBAG LiDAR chimney/terrace jumps across identical mansards!)
    const roofs = seriesList.map(s => s.roof).filter((r): r is NonNullable<BlueprintSeries['roof']> => !!r);
    const medRidge = roofs.length
      ? +medianNum(roofs.map(r => r.ridgeAboveEavesM ?? 2.0)).toFixed(2)
      : 2.0;
    const medRoofForm = roofs[Math.floor(roofs.length / 2)]?.form ?? 'mansard';
    const medRoofMat = roofs[Math.floor(roofs.length / 2)]?.material ?? 'slate';
    const medRoofCol = roofs[Math.floor(roofs.length / 2)]?.colour;

    // Median cornice
    const cornices = seriesList.map(s => s.cornice).filter((c): c is NonNullable<BlueprintSeries['cornice']> => !!c && c.style !== 'none');
    const medCorniceH = cornices.length ? +medianNum(cornices.map(c => c.y1 - c.y0)).toFixed(2) : 0.56;
    const refCornice = cornices[Math.floor(cornices.length / 2)];

    // Median crown geometry (when cluster shares a crown kind, e.g. centered pedimented dormers)
    const hasCrown = (seriesList[0].crowns?.length ?? 0) === 1;
    let medCrownRise = 1.5;
    let medCrownSpan = 0.34;
    let medCrownCol: string | undefined;
    let medAtticH = 0.85;
    if (hasCrown) {
      const crs = seriesList.map(s => s.crowns![0]);
      medCrownRise = +medianNum(crs.map(c => c.riseM ?? 1.5)).toFixed(2);
      medCrownSpan = +medianNum(crs.map(c => (c.t1 ?? 0.67) - (c.t0 ?? 0.33))).toFixed(3);
      medCrownCol = crs[Math.floor(crs.length / 2)].wallColour;
      const aHs = crs
        .map(c => c.openings?.[0])
        .filter((o): o is NonNullable<typeof o> => !!o)
        .map(o => o.y1 - o.y0);
      if (aHs.length) medAtticH = +medianNum(aHs).toFixed(2);
    }

    // Median storeyRow vertical bounds (y0, y1) & uniform width per floor
    const nRows = seriesList[0].storeyRows!.length;
    const medRowY0 = Array.from({length: nRows}, (_, ri) => +medianNum(seriesList.map(s => s.storeyRows![ri].y0)).toFixed(2));
    const medRowY1 = Array.from({length: nRows}, (_, ri) => +medianNum(seriesList.map(s => s.storeyRows![ri].y1)).toFixed(2));
    const maxRowY1 = +(medEaves - (refCornice ? medCorniceH : 0) - requiredCorniceClearance(seriesList[0])).toFixed(2);
    for (let ri = 0; ri < nRows; ri++) {
      if (medRowY1[ri] > maxRowY1) medRowY1[ri] = maxRowY1;
    }
    const refRows = seriesList[Math.floor(seriesList.length / 2)].storeyRows!;

    // Median bands (speklagen) if majority of terrace has bands
    const bandMembers = seriesList.filter(s => (s.bands?.length ?? 0) >= 2);
    const refBands = bandMembers.length >= Math.ceil(seriesList.length / 2)
      ? bandMembers[Math.floor(bandMembers.length / 2)].bands!.map(b => ({...b}))
      : null;

    for (const s of seriesList) {
      let changed = false;
      if (Math.abs(s.eavesM - medEaves) > 0.02) {
        s.eavesM = medEaves;
        changed = true;
      }
      if (s.palette.wall !== medWallHex && rgbMaxDiff(s.palette.wall, medWallHex) <= 46) {
        s.palette.wall = medWallHex;
        changed = true;
      }
      if (s.roof || roofs.length) {
        const curR = s.roof?.ridgeAboveEavesM ?? 2.0;
        if (!s.roof || Math.abs(curR - medRidge) > 0.04 || s.roof.form !== medRoofForm) {
          s.roof = {
            ...(s.roof ?? {}),
            form: medRoofForm,
            ridgeAboveEavesM: medRidge,
            material: medRoofMat,
            ...(medRoofCol ? {colour: medRoofCol} : {}),
          };
          changed = true;
        }
      }
      if (refCornice && s.cornice && s.cornice.style !== 'none') {
        const ny0 = +(medEaves - medCorniceH).toFixed(2);
        if (Math.abs(s.cornice.y1 - medEaves) > 0.02 || Math.abs(s.cornice.y0 - ny0) > 0.02) {
          s.cornice = {...refCornice, y0: ny0, y1: medEaves};
          changed = true;
        }
      }
      if (hasCrown && s.crowns?.[0]) {
        const cr = s.crowns[0];
        const mid = ((cr.t0 ?? 0) + (cr.t1 ?? 1)) / 2;
        const nt0 = +Math.max(0, mid - medCrownSpan / 2).toFixed(3);
        const nt1 = +Math.min(1, mid + medCrownSpan / 2).toFixed(3);
        if (
          Math.abs((cr.riseM ?? 0) - medCrownRise) > 0.04 ||
          Math.abs((cr.t0 ?? 0) - nt0) > 0.02 ||
          cr.wallColour !== medCrownCol
        ) {
          cr.riseM = medCrownRise;
          if (cr.kind === 'dormer' || cr.kind === 'parapet-block' || cr.kind === 'crest') {
            cr.t0 = nt0;
            cr.t1 = nt1;
          }
          if (medCrownCol) cr.wallColour = medCrownCol;
          if (cr.openings?.[0]) {
            const ao = cr.openings[0];
            ao.y0 = +(medEaves + 0.16).toFixed(2);
            ao.y1 = +(medEaves + 0.16 + Math.min(medCrownRise - 0.25, medAtticH)).toFixed(2);
          }
          changed = true;
        }
      }
      for (let ri = 0; ri < nRows; ri++) {
        const r = s.storeyRows![ri];
        if (Math.abs(r.y0 - medRowY0[ri]) > 0.03 || Math.abs(r.y1 - medRowY1[ri]) > 0.03) {
          r.y0 = medRowY0[ri];
          r.y1 = medRowY1[ri];
          changed = true;
        }
        if (refRows[ri].archRing && !r.archRing) {
          r.archRing = {...refRows[ri].archRing};
          r.head = refRows[ri].head;
          changed = true;
        }
      }
      if (refBands) {
        s.bands = refBands.map(b => ({...b}));
        changed = true;
      }
      if (changed) fixes++;
    }
  }
  return fixes;
}
