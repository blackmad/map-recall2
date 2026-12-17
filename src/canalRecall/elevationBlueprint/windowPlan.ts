/**
 * Holistic Architectural Window & Storey-Stack Planner for `ElevationBlueprint`.
 *
 * Replaces fragile bottom-up CV bounding-box patches with a principled Amsterdam facade model:
 *   1. Vertical Storey-Stack Solver:
 *      - Splits vertically merged multi-storey rows (`h >= 3.35 m`) into 2 or 3 crisp storeys.
 *      - Deduplicates vertically overlapping rows and merges squat double-ground transom shards.
 *      - Detects and fills ANY blank vertical void (`>= 2.25 m` empty wall on 1st, middle, or top floor)
 *        using the building's natural floor-to-floor pitch (`2.45–3.35 m`) and Amsterdam window hierarchy
 *        (slightly taller bel-etage, slightly shorter top attic floor).
 *   2. Horizontal Bay-Lattice Harmonizer:
 *      - Derives a clean vertical column lattice across storeys (completing missing bays, splitting wide blobs,
 *        rescuing tree-occluded sparse facades, clamping clear of party walls, and centering symmetric grids).
 *      - Aligns residential ground-floor bays cleanly to the upper lattice and removes tiny slit windows.
 */
import type {BlueprintOpening, BlueprintSeries, StoreyRowSpec} from './types.ts';

const isDoorKind = (k: string) => k === 'door' || k === 'shop-door' || k === 'residential-door' || k === 'garage';

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const round2 = (v: number) => +v.toFixed(2);
const round3 = (v: number) => +v.toFixed(3);

function median(xs: number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/** Generate evenly spaced, centered horizontal bay centers + sleek Amsterdam window width for `n` bays. */
export function makeSymmetricBays(n: number, preferredW?: number): {bays: number[]; width: number} {
  const count = Math.max(1, Math.min(12, Math.round(n)));
  const minPier = count >= 5 ? 0.032 : count === 1 ? 0.14 : 0.055;
  const maxW = (1 - minPier * (count + 1)) / count;
  const defaultTarget = count === 1 ? 0.52 : count === 2 ? 0.27 : count === 3 ? 0.205 : Math.min(0.22, 0.68 / count);
  const targetW = preferredW !== undefined ? Math.min(preferredW, maxW) : Math.min(defaultTarget, maxW);
  const w = round3(Math.max(0.06, targetW));
  const pier = (1 - count * w) / (count + 1);
  const bays = Array.from({length: count}, (_, k) => round3(pier + w / 2 + k * (w + pier)));
  return {bays, width: w};
}

/** Choose a sensible default bay count for an Amsterdam facade of width `W` metres. */
function defaultBayCountForWidth(W: number): number {
  if (W < 2.6) return 1;
  if (W < 3.8) return 2;
  if (W < 6.4) return 3;
  if (W < 9.2) return 4;
  return Math.min(10, Math.max(4, Math.round(W / 1.9)));
}

/** Minimum masonry clearance below the cornice/eaves so top-floor windows & lintels never jam into the cornice. */
export function requiredCorniceClearance(s: BlueprintSeries): number {
  const hasCornice = !!(s.cornice && s.cornice.style !== 'none');
  const rows = s.storeyRows ?? [];
  const topRow = rows.length ? rows.reduce((a, b) => (b.y1 > a.y1 ? b : a)) : undefined;
  const hasTopTrim = !!(topRow?.archRing || (topRow?.surround && topRow.surround.kind !== 'none'));
  if (hasCornice) return hasTopTrim ? 0.38 : 0.30;
  return hasTopTrim ? 0.30 : 0.24;
}

/**
 * Holistic window & storey-stack solver for a single `BlueprintSeries`.
 * Returns the number of structural repairs applied.
 */
export function harmonizeSeriesWindowPlan(s: BlueprintSeries, W: number): number {
  let fixes = 0;
  const groundH = s.groundHeightM ?? (s.retail ? s.retail.y1 : 3.4);
  const facadeCeiling = s.cornice && s.cornice.style !== 'none' ? Math.min(s.eavesM, s.cornice.y0) : s.eavesM;
  const corniceGap = requiredCorniceClearance(s);
  const maxTop = round2(facadeCeiling - corniceGap);

  // 1. Clamp top-floor rows strictly below cornice/eaves, drop phantom above-cornice rows,
  //    and drop fake squished shop-transom mezzanine stubs above a retail pui!
  const retailTop = s.retail ? s.retail.y1 : 0;
  const clampedRows: StoreyRowSpec[] = [];
  for (const r of s.storeyRows ?? []) {
    if (retailTop > 0 && r.y0 < retailTop + 0.44) {
      if (r.y1 > retailTop + 1.45) {
        r.y0 = round2(retailTop + 0.44);
        fixes++;
      } else {
        fixes++;
        continue; // shop transom / fake mezzanine stub -> drop!
      }
    }
    if (r.y0 >= maxTop - 0.5) {
      fixes++;
      continue;
    }
    if (r.y1 > maxTop) {
      r.y1 = maxTop;
      fixes++;
    }
    clampedRows.push(r);
  }
  clampedRows.sort((a, b) => a.y0 - b.y0);
  // Drop any remaining squished fake mezzanine row (< 1.15m tall right above retail) when real upper floors sit above it
  if (retailTop > 0 && clampedRows.length >= 2) {
    const r0 = clampedRows[0], r1 = clampedRows[1];
    if (r0.y0 < retailTop + 0.95 && r0.y1 - r0.y0 < 1.15 && r1.y1 - r1.y0 >= 1.35) {
      clampedRows.shift();
      fixes++;
    }
  }

  // 2. Split vertically merged multi-storey rows (h >= 4.25m -> 2 or 3 crisp storeys; preserves real 3.2-3.9m tall Dutch bel-etage windows!)
  const splitRows: StoreyRowSpec[] = [];
  for (let ri = 0; ri < clampedRows.length; ri++) {
    const r = clampedRows[ri];
    const h = r.y1 - r.y0;
    if (h >= 4.25) {
      const nSplit = h >= 5.6 ? 3 : 2;
      const spandrel = nSplit === 3 ? 0.52 : 0.58;
      const usable = h - spandrel * (nSplit - 1);
      const shares = nSplit === 3 ? [1 / 3, 1 / 3, 1 / 3] : ri === 0 ? [0.55, 0.45] : [0.5, 0.5];
      let curY = r.y0;
      for (let k = 0; k < nSplit; k++) {
        const subH = usable * shares[k];
        const subY0 = round2(curY);
        const subY1 = k === nSplit - 1 ? r.y1 : round2(curY + subH);
        const subRow: StoreyRowSpec = {
          ...r,
          y0: subY0,
          y1: subY1,
          bays: [...r.bays],
          width: Array.isArray(r.width) ? [...r.width] : r.width,
        };
        delete subRow.bayY;
        splitRows.push(subRow);
        curY = subY1 + spandrel;
      }
      fixes++;
    } else {
      splitRows.push(r);
    }
  }
  s.storeyRows = splitRows;

  // 3. Deduplicate vertically overlapping storeyRows (keep fullest rows; trim slight touches, drop interleaved shards)
  if (s.storeyRows.length >= 2) {
    const beforeLen = s.storeyRows.length;
    const byFullness = [...s.storeyRows].sort((a, b) => b.bays.length - a.bays.length || a.y0 - b.y0);
    const keptRows: StoreyRowSpec[] = [];
    let trimmed = false;
    for (const cand of byFullness) {
      let y0 = cand.y0, y1 = cand.y1;
      let drop = false;
      for (const ex of keptRows) {
        const ov = Math.min(y1, ex.y1) - Math.max(y0, ex.y0);
        if (ov <= 0.06) continue;
        if (ov > 0.32) {
          drop = true;
          break;
        }
        if ((y0 + y1) / 2 < (ex.y0 + ex.y1) / 2) y1 = round2(ex.y0 - 0.14);
        else y0 = round2(ex.y1 + 0.14);
        trimmed = true;
        if (y1 - y0 < 0.55) {
          drop = true;
          break;
        }
      }
      if (!drop) keptRows.push(trimmed ? {...cand, y0, y1} : cand);
    }
    keptRows.sort((a, b) => a.y0 - b.y0);
    if (keptRows.length !== beforeLen || trimmed) {
      s.storeyRows = keptRows;
      fixes++;
    }
  }

  // 4. Merge squat double-ground storeyRows[0] (van-occluded upper transom shard) into ground floor
  if (!s.retail && s.storeyRows.length >= 2 && (s.openings?.length ?? 0) > 0) {
    const gOps = s.openings!.filter(o => o.y0 < groundH + 0.2);
    if (gOps.length) {
      const r0 = s.storeyRows[0], r1 = s.storeyRows[1];
      const r0h = r0.y1 - r0.y0;
      const maxG = Math.max(...gOps.map(o => o.y1));
      const gapBelow = r0.y0 - maxG;
      const gapAbove = r1.y0 - r0.y1;
      if (r0.y0 <= groundH + 0.5 && r0h <= 1.55 && (gapBelow <= 0.55 || gapAbove >= 1.05)) {
        s.storeyRows.shift();
        const newGh = round2(Math.min(4.25, Math.max(groundH, Math.min(r1.y0 - 0.35, r0.y1 - 0.1))));
        s.groundHeightM = newGh;
        const targetTop = round2(Math.min(newGh - 0.25, Math.max(2.95, maxG)));
        for (const o of gOps) {
          if (o.kind === 'window' && o.y0 > 0.72) o.y0 = 0.6;
          if (o.y1 < targetTop - 0.15) o.y1 = targetTop;
        }
        fixes++;
      }
    }
  }

  // 5. VERTICAL FLOOR-STACK COMPLETENESS: fill ANY blank floor void (>= 2.25 m empty wall between groundH and ceiling!)
  const curGh = s.groundHeightM ?? groundH;
  const upperStartY = curGh + 0.38;
  const upperAvail = maxTop - curGh;
  if (upperAvail >= 2.2) {
    // Pick a template row style from existing rows, or synthesize a clean default template
    const existingRows = [...s.storeyRows].sort((a, b) => a.y0 - b.y0);
    const fullestRow = existingRows.length
      ? [...existingRows].sort((a, b) => b.bays.length - a.bays.length)[0]
      : null;

    const makeRowFromTemplate = (y0: number, y1: number): StoreyRowSpec => {
      if (fullestRow && fullestRow.bays.length >= 2) {
        return {
          y0: round2(y0),
          y1: round2(y1),
          bays: [...fullestRow.bays],
          width: Array.isArray(fullestRow.width) ? [...fullestRow.width] : fullestRow.width,
          head: fullestRow.head ?? 'flat',
          panes: fullestRow.panes ? [...fullestRow.panes] : [2, 1],
          transomAt: fullestRow.transomAt ?? 0.72,
          frameColour: fullestRow.frameColour,
          surround: fullestRow.surround,
        };
      }
      const sym = makeSymmetricBays(defaultBayCountForWidth(W));
      return {
        y0: round2(y0),
        y1: round2(y1),
        bays: sym.bays,
        width: sym.width,
        head: 'flat',
        panes: [2, 1],
        transomAt: 0.72,
      };
    };

    const obsHeights = existingRows.map(r => r.y1 - r.y0).filter(h => h >= 1.1 && h <= 2.8);
    const typWinH = obsHeights.length ? clamp(median(obsHeights), 1.45, 2.25) : 1.85;
    const obsPitches: number[] = [];
    for (let k = 0; k < existingRows.length - 1; k++) {
      const p = existingRows[k + 1].y0 - existingRows[k].y0;
      if (p >= 2.1 && p <= 3.6) obsPitches.push(p);
    }
    const typPitch = obsPitches.length ? clamp(median(obsPitches), 2.45, 3.25) : Math.max(2.65, typWinH + 0.82);

    const fillSpan = (spanY0: number, spanY1: number, isTopZone: boolean): StoreyRowSpec[] => {
      const span = spanY1 - spanY0;
      if (span < 1.35) return [];
      const nFloors = Math.max(1, Math.min(6, Math.round(span / typPitch)));
      const step = span / nFloors;
      const out: StoreyRowSpec[] = [];
      for (let k = 0; k < nFloors; k++) {
        const slotY0 = spanY0 + k * step;
        const slotY1 = spanY0 + (k + 1) * step;
        const isVeryTop = isTopZone && k === nFloors - 1;
        const desiredH = Math.min(slotY1 - slotY0 - 0.35, isVeryTop ? Math.min(typWinH, 1.85) : typWinH);
        const h = clamp(desiredH, 1.15, Math.max(1.15, slotY1 - slotY0 - 0.25));
        const pad = Math.max(0.12, (slotY1 - slotY0 - h) / 2);
        const wy0 = slotY0 + pad;
        const wy1 = Math.min(maxTop, wy0 + h);
        if (wy1 - wy0 >= 0.95) out.push(makeRowFromTemplate(wy0, wy1));
      }
      return out;
    };

    const completedRows: StoreyRowSpec[] = [];
    if (existingRows.length === 0) {
      // Completely blank upper facade -> generate full multi-storey window stack!
      completedRows.push(...fillSpan(upperStartY, maxTop, true));
      if (completedRows.length) fixes++;
    } else {
      // Check blank 1st floor below rows[0]
      if (existingRows[0].y0 - curGh >= 2.25) {
        const added = fillSpan(curGh + 0.35, existingRows[0].y0 - 0.45, false);
        if (added.length) {
          completedRows.push(...added);
          fixes++;
        }
      }
      for (let k = 0; k < existingRows.length; k++) {
        completedRows.push(existingRows[k]);
        if (k + 1 < existingRows.length) {
          const gap = existingRows[k + 1].y0 - existingRows[k].y1;
          // Require a full empty Dutch storey (>= 2.85m clear wall) before inserting a middle row (never split tall 2-floor facades!)
          if (gap >= 2.85) {
            const added = fillSpan(existingRows[k].y1 + 0.45, existingRows[k + 1].y0 - 0.45, false);
            if (added.length) {
              completedRows.push(...added);
              fixes++;
            }
          }
        }
      }
      // Check blank top floor above lastRow (when the house has a gable crown, 3DBAG eaves often sit partway up the gable,
      // so require a much larger gap >= 3.45m to avoid inventing a fake extra attic floor inside the gable!)
      const last = existingRows[existingRows.length - 1];
      const hasGableCrown = (s.crowns ?? []).some(
        c => c.kind && c.kind !== 'dormer' && c.kind !== 'arch-crest' && c.kind !== 'segmental',
      );
      const topGapMin = hasGableCrown ? 3.45 : 2.95;
      if (facadeCeiling - last.y1 >= topGapMin) {
        const added = fillSpan(last.y1 + 0.48, maxTop, true);
        if (added.length) {
          completedRows.push(...added);
          fixes++;
        }
      }
    }
    if (completedRows.length !== existingRows.length) {
      completedRows.sort((a, b) => a.y0 - b.y0);
      s.storeyRows = completedRows;
    }
  }

  // 6. HORIZONTAL BAY-LATTICE HARMONIZATION
  if (s.storeyRows.length >= 1) {
    // 6a. Rescue sparse upper facades (<=1 bay on every floor for W >= 3.6m, e.g. occluded corner houses)
    if (W >= 3.6 && Math.max(...s.storeyRows.map(r => r.bays.length)) <= 1) {
      const sym = makeSymmetricBays(defaultBayCountForWidth(W));
      for (const r of s.storeyRows) {
        r.bays = [...sym.bays];
        r.width = sym.width;
        delete r.bayY;
        delete r.bayKind;
        delete r.bayHead;
        delete r.bayPanes;
        delete r.baySurround;
        delete r.bayGlass;
      }
      fixes++;
    }

    // 6b. Complete missing vertical bay columns & split merged double-wide blobs on 2..6 bay facades
    if (s.storeyRows.length >= 2) {
      const maxBays = Math.max(...s.storeyRows.map(r => r.bays.length));
      const minBays = Math.min(...s.storeyRows.map(r => r.bays.length));
      if (maxBays >= 2 && maxBays <= 6 && minBays < maxBays) {
        const clusters: {ts: number[]; ws: number[]; rowIdxs: Set<number>}[] = [];
        const allWs: number[] = [];
        for (const r of s.storeyRows) {
          const ws = Array.isArray(r.width) ? r.width : r.bays.map(() => r.width as number);
          r.bays.forEach((_, bi) => allWs.push(ws[bi] ?? 0.18));
        }
        const medW = median(allWs) || 0.18;

        s.storeyRows.forEach((r, ri) => {
          const ws = Array.isArray(r.width) ? r.width : r.bays.map(() => r.width as number);
          r.bays.forEach((bt, bi) => {
            const bw = ws[bi] ?? medW;
            if (bw > medW * 1.55 && maxBays >= 3) return;
            const hit = clusters.find(c => Math.abs(c.ts.reduce((a, b) => a + b, 0) / c.ts.length - bt) <= 0.065);
            if (hit) {
              hit.ts.push(bt);
              hit.ws.push(bw);
              hit.rowIdxs.add(ri);
            } else {
              clusters.push({ts: [bt], ws: [bw], rowIdxs: new Set([ri])});
            }
          });
        });

        const canonCols = clusters
          .filter(c => c.rowIdxs.size >= 2 || (s.storeyRows!.length === 2 && c.rowIdxs.size >= 1))
          .map(c => ({
            t: round3(c.ts.reduce((a, b) => a + b, 0) / c.ts.length),
            w: round3(median(c.ws)),
          }))
          .sort((a, b) => a.t - b.t);

        if (canonCols.length >= 2 && canonCols.length <= 6) {
          for (const r of s.storeyRows) {
            const ws = Array.isArray(r.width) ? [...r.width] : r.bays.map(() => r.width as number);
            const pairs: {t: number; w: number}[] = [];
            for (let bi = 0; bi < r.bays.length; bi++) {
              const bt = r.bays[bi], bw = ws[bi] ?? medW;
              const covered = canonCols.filter(c => c.t >= bt - bw / 2 - 0.04 && c.t <= bt + bw / 2 + 0.04);
              if (bw > medW * 1.55 && covered.length >= 2) {
                for (const c of covered) pairs.push({t: c.t, w: c.w});
              } else {
                pairs.push({t: bt, w: bw});
              }
            }
            const rowMidY = (r.y0 + r.y1) / 2;
            for (const c of canonCols) {
              const hasNear = pairs.some(p => Math.abs(p.t - c.t) <= 0.08 || (c.t >= p.t - p.w / 2 && c.t <= p.t + p.w / 2));
              const inErker = (s.erkers ?? []).some(e => rowMidY >= e.y0 && rowMidY <= e.y1 && c.t >= e.t0 - 0.03 && c.t <= e.t1 + 0.03);
              if (!hasNear && !inErker) pairs.push({t: c.t, w: c.w});
            }
            pairs.sort((a, b) => a.t - b.t);
            if (pairs.length !== r.bays.length || pairs.some((p, k) => Math.abs(p.t - r.bays[k]) > 0.01)) {
              r.bays = pairs.map(p => round3(p.t));
              const allSameW = pairs.every(p => Math.abs(p.w - pairs[0].w) < 0.015);
              r.width = allSameW ? round3(pairs[0].w) : pairs.map(p => round3(p.w));
              delete r.bayY;
              delete r.bayKind;
              delete r.bayHead;
              delete r.bayPanes;
              delete r.baySurround;
              delete r.bayGlass;
              fixes++;
            }
          }
        }
      }
    }

    // 6c. Enforce crisp edge margins, non-overlapping piers, and symmetric centering on uniform grids
    const uniformCounts = new Set(s.storeyRows.map(r => r.bays.length));
    const uniformN = uniformCounts.size === 1 ? s.storeyRows[0].bays.length : 0;
    let centeredCols: {bays: number[]; width: number} | null = null;
    if (uniformN >= 2 && uniformN <= 5) {
      const ref = s.storeyRows[s.storeyRows.length >= 2 ? 1 : 0];
      const ws = Array.isArray(ref.width) ? ref.width : ref.bays.map(() => ref.width as number);
      const minW = Math.min(...ws), maxW = Math.max(...ws);
      if (maxW / Math.max(0.01, minW) <= 1.25) {
        const avgW = round3(ws.reduce((a, b) => a + b, 0) / ws.length);
        const ts = ref.bays;
        const meanT = ts.reduce((a, b) => a + b, 0) / ts.length;
        const gaps = ts.slice(1).map((t, k) => t - ts[k]);
        const minGap = Math.min(...gaps), maxGap = Math.max(...gaps);
        const hasClip = ts.some((t, k) => t - ws[k] / 2 < 0.02 || t + ws[k] / 2 > 0.98);
        if (hasClip || Math.abs(meanT - 0.5) > 0.045 || (gaps.length >= 2 && maxGap / Math.max(0.01, minGap) > 1.45)) {
          centeredCols = makeSymmetricBays(uniformN, avgW);
        }
      }
    }
    for (const r of s.storeyRows) {
      if (centeredCols && r.bays.length === centeredCols.bays.length) {
        r.bays = [...centeredCols.bays];
        r.width = centeredCols.width;
        fixes++;
        continue;
      }
      const ws = Array.isArray(r.width) ? [...r.width] : r.bays.map(() => r.width as number);
      let changed = false;
      const n = r.bays.length;
      const pierMin = 0.035;
      const totalW = ws.reduce((a, b) => a + b, 0);
      const maxTotalW = 1 - pierMin * (n + 1);
      if (totalW > maxTotalW && n >= 1) {
        const scale = maxTotalW / totalW;
        for (let k = 0; k < n; k++) ws[k] = round3(ws[k] * scale);
        changed = true;
      }
      const nextBays = [...r.bays];
      for (let k = 0; k < n; k++) {
        const half = ws[k] / 2;
        const lo = k === 0 ? pierMin + half : nextBays[k - 1] + ws[k - 1] / 2 + pierMin + half;
        const hi = 1 - pierMin - half;
        const clamped = round3(Math.max(lo, Math.min(hi, nextBays[k])));
        if (Math.abs(clamped - nextBays[k]) > 0.004) {
          nextBays[k] = clamped;
          changed = true;
        }
      }
      if (n >= 1) {
        const lastHi = 1 - pierMin - ws[n - 1] / 2;
        if (nextBays[n - 1] > lastHi + 0.002) {
          nextBays[n - 1] = round3(Math.max(pierMin + ws[n - 1] / 2, lastHi));
          changed = true;
        }
      }
      for (let k = n - 2; k >= 0; k--) {
        const maxT = nextBays[k + 1] - ws[k + 1] / 2 - pierMin - ws[k] / 2;
        if (nextBays[k] > maxT + 0.002) {
          nextBays[k] = round3(Math.max(pierMin + ws[k] / 2, maxT));
          changed = true;
        }
      }
      if (changed) {
        r.bays = nextBays;
        r.width = Array.isArray(r.width) ? ws : ws[0];
        fixes++;
      }
    }

    // 6d. Remove freakish tiny sliver storeyRows (< 0.75 m tall unless it's a top attic mezzanine right under eaves)
    if (s.storeyRows.length >= 3) {
      const before = s.storeyRows.length;
      s.storeyRows = s.storeyRows.filter((r, idx) => idx === s.storeyRows!.length - 1 || r.y1 - r.y0 >= 0.8);
      if (s.storeyRows.length < before) fixes++;
    }

    // 6e. Vertical Dutch window proportion guard: prevent stubby landscape/square windows on wide multi-bay houses!
    for (const r of s.storeyRows) {
      if (r.bays.length < 3) continue;
      if (r.panes?.[0] === 3 && r.panes?.[1] === 1 && !r.transomAt) continue; // preserve explicit wide-ribbon strips
      const rowH = r.y1 - r.y0;
      const ws = Array.isArray(r.width) ? [...r.width] : r.bays.map(() => r.width as number);
      let slimmed = false;
      for (let k = 0; k < ws.length; k++) {
        if ((r.bayPanes?.[k]?.[0] ?? 1) >= 3) continue; // preserve intentional tripartite wide bay windows
        const winWm = ws[k] * W;
        if (winWm > 1.18 && rowH / winWm < 1.25) {
          const targetWm = Math.max(0.92, Math.min(1.14, rowH / 1.22));
          const targetFrac = round3(Math.max(0.145, targetWm / W));
          if (targetFrac < ws[k] - 0.008) {
            ws[k] = targetFrac;
            slimmed = true;
          }
        }
      }
      if (slimmed) {
        const allSameW = ws.every(w => Math.abs(w - ws[0]) < 0.012);
        r.width = allSameW ? round3(ws[0]) : ws.map(w => round3(w));
        fixes++;
      }
    }
  }

  // 7. GROUND-FLOOR ALIGNMENT: fill missing ground bays when upper lattice has 3..4 clean bays and ground only has 2!
  if (!s.retail && s.storeyRows.length > 0 && W >= 3.8) {
    const ghNow = s.groundHeightM ?? groundH;
    s.openings = s.openings ?? [];
    const gOps = s.openings.filter(o => o.y0 < ghNow - 0.15 && o.tUnits !== 'm');
    const refRow = s.storeyRows[0];
    const hasWideGroundWin = gOps.some(o => !isDoorKind(o.kind) && o.t1 - o.t0 >= 0.30);
    const existingWins = gOps.filter(o => !isDoorKind(o.kind) && o.y1 > 1.35);
    const gDoors = gOps.filter(o => isDoorKind(o.kind));
    const hasRaisedBelEtage = gDoors.some(d => !!d.stoop || d.y0 >= 0.45);
    // 7a. Holistic car/bike-occlusion sill repair: street-level Amsterdam residential ground windows sit on a low ~0.60m plinth
    // and align near the adjacent door head — NOT floating at y0=1.2-1.5m where parked cars/bikes clipped CV!
    if (!hasRaisedBelEtage && existingWins.length > 0) {
      const cellarSlits = gOps.filter(o => !isDoorKind(o.kind) && o.y1 <= 1.35);
      const maxDoorY1 = gDoors.length ? Math.max(...gDoors.map(d => d.y1)) : 0;
      const targetHead = maxDoorY1 >= 2.45 ? round2(Math.min(ghNow - 0.16, maxDoorY1)) : 0;
      for (const w of existingWins) {
        const hasCellarUnder = cellarSlits.some(c => Math.min(c.t1, w.t1) - Math.max(c.t0, w.t0) > 0.03);
        if (!hasCellarUnder && w.y0 > 0.72) {
          w.y0 = 0.60;
          fixes++;
        }
        // Prevent orphaned 4.5-5.2m bel-etage window heights on normal street-level ground floors!
        const maxNormalY1 = round2(Math.min(ghNow - 0.14, 3.65));
        if (w.y1 > maxNormalY1 + 0.15) {
          w.y1 = maxNormalY1;
          fixes++;
        }
        if (targetHead > 0 && w.y1 < targetHead - 0.16 && w.y1 - w.y0 < 2.25) {
          w.y1 = targetHead;
          fixes++;
        }
      }
    }
    // 7b. Inherit arched residential doorway head + archRing when the house's upper windows are arched (classic 1880s-1900s Oud-West townhouses!)
    if ((refRow.head === 'segmental' || refRow.head === 'round' || !!refRow.archRing) && gDoors.length > 0) {
      for (const d of gDoors) {
        if (!d.head || d.head === 'flat') {
          d.head = refRow.head === 'round' ? 'round' : 'segmental';
          if (refRow.archRing && !d.archRing) d.archRing = {...refRow.archRing};
          fixes++;
        }
      }
    }
    if (gOps.length > 0 && !hasWideGroundWin && refRow.bays.length >= 3 && refRow.bays.length <= 5 && gOps.length < refRow.bays.length) {
      const refWs = Array.isArray(refRow.width) ? refRow.width : refRow.bays.map(() => refRow.width as number);
      const winY0 = existingWins.length ? Math.min(0.68, round2(median(existingWins.map(o => o.y0)))) : 0.60;
      const winY1 = existingWins.length
        ? round2(median(existingWins.map(o => o.y1)))
        : round2(Math.min(ghNow - 0.22, 2.85));
      for (let bi = 0; bi < refRow.bays.length; bi++) {
        const bt = refRow.bays[bi], bw = Math.min(0.28, refWs[bi] ?? 0.2);
        const t0 = round3(Math.max(0.04, bt - bw / 2));
        const t1 = round3(Math.min(0.96, bt + bw / 2));
        const overlapsExisting = gOps.some(o => Math.min(o.t1, t1) - Math.max(o.t0, t0) > -0.025);
        if (!overlapsExisting) {
          const added: BlueprintOpening = {
            t0,
            t1,
            tUnits: 'frac',
            y0: winY0,
            y1: winY1,
            kind: 'window',
            head: refRow.head ?? 'flat',
            panes: [2, 1],
            transomAt: 0.72,
          };
          s.openings.push(added);
          gOps.push(added);
          fixes++;
        }
      }
    }
  }

  // 8. BALCONY BAY-SNAPPING: prevent noisy CV balconies from bleeding halfway across a second window bay!
  if (s.balconies?.length && s.storeyRows.length > 0) {
    for (const b of s.balconies) {
      const row = s.storeyRows.reduce((best, r) =>
        Math.abs(r.y0 - b.floorY) < Math.abs(best.y0 - b.floorY) ? r : best,
      );
      if (!row || row.bays.length < 2) continue;
      const ws = Array.isArray(row.width) ? row.width : row.bays.map(() => row.width as number);
      const covered: number[] = [];
      for (let bi = 0; bi < row.bays.length; bi++) {
        const bw = ws[bi] ?? 0.2;
        const bt0 = row.bays[bi] - bw / 2, bt1 = row.bays[bi] + bw / 2;
        const ov = Math.min(b.t1, bt1) - Math.max(b.t0, bt0);
        // Only count a bay as genuinely inside this balcony if >= 85% of the window width is spanned (prevents CV bleed into adjacent bay!)
        if (ov >= bw * 0.85) covered.push(bi);
      }
      if (covered.length >= 1 && covered.length < row.bays.length) {
        const first = covered[0], last = covered[covered.length - 1];
        const snap0 = round3(clamp(row.bays[first] - (ws[first] ?? 0.2) / 2 - 0.045, 0.03, 0.94));
        const snap1 = round3(clamp(row.bays[last] + (ws[last] ?? 0.2) / 2 + 0.045, 0.06, 0.97));
        if (Math.abs(snap0 - b.t0) > 0.03 || Math.abs(snap1 - b.t1) > 0.03) {
          b.t0 = snap0;
          b.t1 = snap1;
          fixes++;
        }
      }
    }
  }

  // 9. AUTHENTIC DUTCH TALL-SASH & GROUND-FLOOR PROPORTION HARMONIZER:
  //    Transforms squat generic square windows (1.3-1.6m) & stubby residential ground windows into crisp,
  //    slender tall Amsterdam proportions whenever vertical masonry clearance permits!
  if (s.storeyRows.length > 0) {
    const sorted = [...s.storeyRows].sort((a, b) => a.y0 - b.y0);
    const ghNow = s.groundHeightM ?? groundH;
    const minRow0Floor = s.retail ? s.retail.y1 + 0.44 : ghNow + 0.36;
    for (let ri = 0; ri < sorted.length; ri++) {
      const r = sorted[ri];
      const h = r.y1 - r.y0;
      const isTop = ri === sorted.length - 1 && sorted.length >= 3;
      const targetH = isTop ? 1.75 : 2.08;
      if (h >= 1.05 && h < targetH - 0.08) {
        const floorLim = ri === 0 ? minRow0Floor : sorted[ri - 1].y1 + 0.46;
        const ceilLim = ri + 1 < sorted.length ? sorted[ri + 1].y0 - 0.46 : maxTop;
        const avail = ceilLim - floorLim;
        if (avail >= h + 0.12) {
          const newH = Math.min(targetH, avail);
          const grow = newH - h;
          const downRoom = Math.max(0, r.y0 - floorLim);
          const upRoom = Math.max(0, ceilLim - r.y1);
          const dDown = Math.min(downRoom, grow * 0.42);
          const dUp = Math.min(upRoom, grow - dDown);
          const dDown2 = Math.min(downRoom - dDown, grow - dDown - dUp);
          r.y0 = round2(r.y0 - dDown - dDown2);
          r.y1 = round2(r.y1 + dUp);
          fixes++;
        }
      }
      // Sleek overly-wide 3-bay squares (0.24+) to classic slender Dutch proportions (0.205)
      if (r.bays.length === 3 && typeof r.width === 'number' && r.width > 0.225 && W >= 4.4 && W <= 7.0) {
        r.width = 0.205;
        fixes++;
      }
    }
  }
  if (!s.retail && s.openings?.length) {
    const ghNow = s.groundHeightM ?? groundH;
    if (ghNow >= 3.0) {
      const gOps = s.openings.filter(o => o.y0 < ghNow - 0.15 && o.y1 > 1.35);
      const maxDoorTop = Math.max(2.85, ...gOps.filter(o => isDoorKind(o.kind)).map(o => o.y1));
      const targetTop = round2(Math.min(ghNow - 0.26, maxDoorTop));
      for (const o of gOps) {
        if (o.kind === 'window' && o.y1 - o.y0 < 1.85 && o.y0 > 0.65 && o.y0 < 1.35) {
          o.y0 = 0.74;
          o.y1 = Math.max(o.y1, targetTop);
          fixes++;
        } else if (o.kind === 'door' && o.y0 === 0 && o.y1 < 2.65 && ghNow >= 3.1) {
          o.y1 = round2(Math.min(ghNow - 0.22, 2.85));
          fixes++;
        }
      }
    }
  }

  // 10. VERTICAL CORNICE-BREATHING & INTER-FLOOR SPANDREL SOLVER:
  //     Guarantees crisp masonry breathing room below the cornice/lintel AND a genuine structural
  //     floor-slab spandrel between ground openings (or retail pui) and 1st-floor windows, and between
  //     every pair of stacked upper storeys — never letting stacked windows nearly touch!
  //     Also collapses physically impossible crammed extra floors (e.g. 4 residential/shop upper floors
  //     squeezed into <2.22m floor-to-floor pitch -> authentic 3-floor Amsterdam proportions!).
  if (s.storeyRows.length > 0) {
    let rows = [...s.storeyRows].sort((a, b) => a.y0 - b.y0);
    const oldY0s = rows.map(r => r.y0);
    const topMax = round2(facadeCeiling - requiredCorniceClearance(s));

    // 10a. Ground residential openings -> 1st-floor window spandrel (>= 0.48m, or >= 0.54m with ground arch/surround)
    let minFloorY = s.retail ? round2(s.retail.y1 + 0.44) : round2((s.groundHeightM ?? groundH) + 0.34);
    if (!s.retail && s.openings?.length) {
      const r0 = rows[0];
      const gOps = s.openings.filter(o => o.y0 < r0.y0 - 0.05 && o.y1 < r0.y1 - 0.25 && o.y1 > 1.35);
      if (gOps.length) {
        const hasGTrim = gOps.some(o => o.archRing || (o.surround && o.surround.kind !== 'none'));
        const minGGap = hasGTrim ? 0.54 : 0.48;
        let maxGY1 = Math.max(...gOps.map(o => o.y1));
        if (r0.y0 - maxGY1 < minGGap) {
          const deficit = minGGap - (r0.y0 - maxGY1);
          // Trim overly tall ground openings down gently first (e.g. bel-etage windows poking into 1st-floor sill)
          const trimTarget = round2(maxGY1 - Math.min(deficit * 0.60, 0.38));
          for (const o of gOps) {
            if (o.y1 <= trimTarget) continue;
            const doorBase = isDoorKind(o.kind)
              ? (o.stoop?.flight === 'inset' ? o.y0 + o.stoop.landingH : o.y0)
              : o.y0;
            const minSafeY1 = isDoorKind(o.kind) ? doorBase + 2.18 : o.y0 + 1.65;
            const nextY1 = round2(Math.max(minSafeY1, trimTarget));
            if (nextY1 < o.y1 - 0.01) {
              o.y1 = nextY1;
              fixes++;
            }
          }
          maxGY1 = Math.max(...gOps.map(o => o.y1));
          if ((s.groundHeightM ?? 0) < maxGY1 + 0.16) {
            s.groundHeightM = round2(maxGY1 + 0.22);
          }
        }
        minFloorY = round2(maxGY1 + minGGap);
      }
    }

    // 10a2. Physical floor-to-floor height guard: 4 upper floors cannot physically fit inside < 8.88m
    //       (< 2.22m gross floor-to-floor pitch -> sub-1.92m ceiling height!). Collapse hallucinated 4th floor -> 3 crisp storeys.
    if (rows.length === 4) {
      const groundTop = s.retail ? s.retail.y1 : (s.groundHeightM ?? groundH);
      const availPerFloor = (facadeCeiling - groundTop) / rows.length;
      const avgPitch = (rows[rows.length - 1].y0 - rows[0].y0) / (rows.length - 1);
      if (availPerFloor < 2.22 && avgPitch <= 2.22) {
        const ref = rows[1] ?? rows[0];
        const span = topMax - minFloorY;
        const sp = ref.archRing || (ref.surround && ref.surround.kind !== 'none') ? 0.56 : 0.52;
        const weights = [1.06, 1.0, 0.94];
        const wSum = weights.reduce((a, b) => a + b, 0);
        const glassBudget = Math.max(3.9, span - sp * 2);
        const collapsed: StoreyRowSpec[] = [];
        let cy = minFloorY;
        for (let k = 0; k < 3; k++) {
          const rh = round2(clamp((glassBudget * weights[k]) / wSum, 1.45, 2.25));
          const src = rows[Math.min(k, rows.length - 1)];
          collapsed.push({
            ...src,
            y0: round2(cy),
            y1: k === 2 ? round2(Math.min(topMax, cy + rh)) : round2(cy + rh),
            bays: [...src.bays],
            width: Array.isArray(src.width) ? [...src.width] : src.width,
          });
          cy += rh + sp;
        }
        // Re-anchor balconies cleanly to the 3 surviving floors (dropping any duplicate 4th-floor balcony!)
        if (s.balconies?.length) {
          const sortedBals = [...s.balconies].sort((a, b) => a.floorY - b.floorY);
          if (sortedBals.length >= 4) {
            // One-per-floor balcony stack (e.g. stacked center balconies) -> remap cleanly onto the 3 real floors
            s.balconies = collapsed.map((r, idx) => ({...sortedBals[idx], floorY: r.y0}));
          } else {
            for (const b of s.balconies) {
              let best = collapsed[0], bestD = Infinity;
              for (const r of collapsed) {
                const d = Math.abs(b.floorY - r.y0);
                if (d < bestD) { bestD = d; best = r; }
              }
              b.floorY = best.y0;
            }
          }
        }
        rows = collapsed;
        s.storeyRows = rows;
        fixes++;
      }
    }

    // 10c. Horizontal inter-bay brick pier clearance: prevent adjacent upper-floor windows from touching or fusing!
    const minPierT = Math.max(0.032, Math.min(0.06, 0.16 / Math.max(2.5, W)));
    for (const r of rows) {
      if (r.bays.length < 2) continue;
      const ws = Array.isArray(r.width) ? [...r.width] : r.bays.map(() => r.width as number);
      let changed = false;
      for (let bi = 0; bi < r.bays.length - 1; bi++) {
        const rightA = r.bays[bi] + ws[bi] / 2;
        const leftB = r.bays[bi + 1] - ws[bi + 1] / 2;
        const gap = leftB - rightA;
        if (gap < minPierT) {
          const trim = (minPierT - gap) / 2 + 0.004;
          ws[bi] = round3(Math.max(0.09, ws[bi] - trim));
          ws[bi + 1] = round3(Math.max(0.09, ws[bi + 1] - trim));
          changed = true;
        }
      }
      if (changed) {
        r.width = Array.isArray(r.width) ? ws : Math.min(...ws);
        fixes++;
      }
    }

    // 10b. Check if any floor-to-floor spandrel, ground-to-1st spandrel, or cornice clearance is violated
    const reqSpandrelAfter = (ri: number) => {
      const r = rows[ri];
      const isArched = r.head === 'relieving' || r.head === 'segmental' || r.head === 'round';
      if (r.archRing || isArched) return 0.62;
      return r.surround && r.surround.kind !== 'none' ? 0.54 : 0.46;
    };
    let violated = rows[0].y0 < minFloorY - 0.01 || rows[rows.length - 1].y1 > topMax + 0.01;
    for (let ri = 0; ri < rows.length - 1 && !violated; ri++) {
      if (rows[ri + 1].y0 - rows[ri].y1 < reqSpandrelAfter(ri) - 0.01) violated = true;
    }

    if (violated && topMax - minFloorY >= rows.length * 1.15) {
      // First clamp ends cleanly
      if (rows[rows.length - 1].y1 > topMax) {
        const top = rows[rows.length - 1];
        const drop = top.y1 - topMax;
        top.y1 = topMax;
        // If lowering y1 made top row shorter than 1.45m and there is spare room below, shift y0 down gently
        if (top.y1 - top.y0 < 1.45 && rows.length >= 2) {
          const prevFloor = rows[rows.length - 2].y1 + reqSpandrelAfter(rows.length - 2);
          const room = Math.max(0, top.y0 - prevFloor);
          top.y0 = round2(top.y0 - Math.min(room, drop));
        }
        fixes++;
      }
      if (rows[0].y0 < minFloorY) {
        const r0 = rows[0];
        const lift = minFloorY - r0.y0;
        r0.y0 = minFloorY;
        if (r0.y1 - r0.y0 < 1.55 && rows.length >= 2) {
          const nextCeil = rows[1].y0 - reqSpandrelAfter(0);
          const room = Math.max(0, nextCeil - r0.y1);
          r0.y1 = round2(r0.y1 + Math.min(room, lift));
        }
        fixes++;
      }

      // Re-check all pairwise spandrels & minimum row heights; if still tight, smoothly rebalance stack across [minFloorY..topMax]!
      let stillTight = rows.some(r => r.y1 - r.y0 < 1.25);
      for (let ri = 0; ri < rows.length - 1 && !stillTight; ri++) {
        if (rows[ri + 1].y0 - rows[ri].y1 < reqSpandrelAfter(ri) - 0.01) stillTight = true;
      }
      if (stillTight) {
        const n = rows.length;
        const spandrels = Array.from({length: Math.max(0, n - 1)}, (_, ri) => reqSpandrelAfter(ri));
        const rawSpanSum = spandrels.reduce((a, b) => a + b, 0);
        const totalAvail = topMax - minFloorY;
        // If total height is ultra-tight, scale spandrels proportionally while keeping >= 0.36m
        const spScale = totalAvail - rawSpanSum < n * 1.18 && rawSpanSum > 0
          ? clamp((totalAvail - n * 1.18) / rawSpanSum, 0.72, 1)
          : 1;
        const usedSpandrels = spandrels.map(sp => round2(sp * spScale));
        const glassBudget = totalAvail - usedSpandrels.reduce((a, b) => a + b, 0);
        const weights = rows.map((r, ri) => clamp(r.y1 - r.y0, 1.25, ri === n - 1 && n >= 3 ? 1.85 : 2.15));
        const wSum = weights.reduce((a, b) => a + b, 0);
        let curY = minFloorY;
        for (let ri = 0; ri < n; ri++) {
          const rh = round2(clamp((glassBudget * weights[ri]) / wSum, 1.15, 2.35));
          rows[ri].y0 = round2(curY);
          rows[ri].y1 = ri === n - 1 ? round2(Math.min(topMax, curY + rh)) : round2(curY + rh);
          if (ri < n - 1) curY = rows[ri].y1 + usedSpandrels[ri];
        }
        fixes++;
      }

      // Keep any balconies anchored to shifted storey rows glued cleanly to their new sill height!
      if (s.balconies?.length) {
        for (const b of s.balconies) {
          let bestIdx = -1, bestD = 0.35;
          for (let ri = 0; ri < oldY0s.length; ri++) {
            const d = Math.abs(b.floorY - oldY0s[ri]);
            if (d < bestD) { bestD = d; bestIdx = ri; }
          }
          if (bestIdx >= 0 && Math.abs(rows[bestIdx].y0 - oldY0s[bestIdx]) > 0.02) {
            b.floorY = rows[bestIdx].y0;
          }
        }
      }
      s.storeyRows = rows;
    }
  }

  return fixes;
}
