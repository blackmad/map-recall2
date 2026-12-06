import polygonClipping, {type Polygon} from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import {buildBazelBlock, LEVELS, type Bay, type BazelFront, type Lv} from './de-bazel-block-kit';
import type {P2, Src} from './hand-block-kit';
import west from './van-hallstraat-west-footprints.json';
import zuid from './van-hallstraat-zuid-footprints.json';
import oost from './van-hallstraat-oost-footprints.json';
import noord from './van-hallstraat-noord-footprints.json';

/**
 * K.P.C. de Bazel's earliest Spaarndammerbuurt block (design 1915-18; BAG 1915; municipal monument 200763; ordekaart object
 * 14525): the perimeter block between the Van Hallstraat and the Van Boetzelaerstraat, 20 housing panden of four storeys
 * round a court. Of the object's 55 panden, the three of the Cavia film house have their own model, and the 32 small sheds
 * in the court (bergingen, 2.2 m) stay with the building tiles: as members they stood up to 10 m off the ring and failed
 * the far-outside audit. Four models in one complex frame, one per side (west 7, zuid 5, oost 3, noord 5 panden;
 * block-complex-prepare.ts --complex --merge-coplanar --foot-to-ground).
 *
 * Every 27 m housing pand carries the same street front, read from the Gemeente Amsterdam panoramas (CC BY 4.0) rectified
 * by landmark-brief.ts --pands (scripts/landmarks/van-hallstraat-de-bazel-brief.md and the per-side vanhall-* crops, the
 * clearest 2025_10_02_08_06_04_00707): two staircases, each with a green door, half-landing windows over dark-brick
 * panels, and a brick gable with cream coping standing over the eaves; between and beside them three-light windows and
 * narrow one-light windows, four storeys; a banded plinth to 2.3 m and a thin cream eaves under a tiled roof. The fronts
 * are found on the block's outline (a straight run of 20-32 m takes the module, one of 10-17 m the one-staircase middle,
 * scaled to it); the 19 m middles of the east and west sides, which the BAG outline breaks, and the corners take the storey style.
 * The corner pavilions and the court take the storey style.
 */
type Part = Src & {nativeRings: number[][][]; complexRings: number[][][]};

/** Storeys read off the 2025_10_02_08_06_04_00707 crop (26.9 m, 40.9 px/m). */
const VH_LV: Lv = {
  ...LEVELS,
  ground: [0.5, 2.05], uppers: [[3.4, 5.0], [6.5, 8.1], [9.6, 11.3]], stair: [[2.6, 3.7], [5.6, 6.9], [8.5, 9.8]], door: [0.05, 2.2],
  plinthTop: 2.3, creamFrom: 12.2, eavesTop: 12.6,
};
const W = (s0: number, s1: number): Bay => ({k: 'w', s0, s1});
const D = (s0: number, s1: number): Bay => ({k: 'd', s0, s1});
/** One 26.9 m housing pand, viewer's left to right. */
const MODULE = 26.9;
const BAYS: Bay[] = [W(0.9, 3.1), W(4.3, 5.2), D(6.1, 7.2), W(8.1, 8.9), W(10.0, 12.3), W(14.9, 17.2), W(18.3, 19.2), D(20.1, 21.2), W(22.1, 22.9), W(24.1, 26.3)];
const STAIRS = [6.65, 20.65];
/** The 14.5 m middle of the north and south sides (2025_10_02_08_06_04_00243, 25.2 px/m): one staircase between a narrow and a three-light window each side. */
const HALF = 14.5;
/**
 * The 8.4 m faces of the rounded corner pavilions (2025_10_02_08_06_04_00237 north face, _00106 east face, 27 px/m): a
 * narrow and a three-light window over four storeys, the narrow one on the north face's left and the east face's right.
 * Measured on the north-east pavilion (pand 0363100012152192) only; drawn on the oost model's corners.
 */
const CORNER = 8.4;
const CORNER_N: Bay[] = [W(2.9, 3.7), W(4.9, 7.0)];
const CORNER_E: Bay[] = [W(1.6, 3.6), W(4.8, 5.6)];
const HALF_BAYS: Bay[] = [W(1.8, 4.0), W(5.2, 6.0), D(6.75, 7.85), W(8.8, 9.6), W(10.7, 12.9)];

function geometry(src: Part, corners = false) {
  const polys: Polygon[] = src.complexRings.map(r => [r.map(p => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100] as [number, number])]);
  const outer = polygonClipping.union(polys[0], ...polys.slice(1)).map(p => p[0]);
  const inRing = (r: number[][], x: number, z: number) => {
    let ins = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) ins = !ins;
    return ins;
  };
  const inBlock = (x: number, z: number) => outer.some(r => inRing(r, x, z));
  const inPand = (x: number, z: number) => src.complexRings.some(r => inRing(r, x, z));
  const fronts: BazelFront[] = [];
  [outer[0]].forEach((r, k) => {
    // the union's outline: every edge faces the street
    // the ring's winding: outward normal of an edge is the side whose test point is outside the ring
    // runs of edges within 0.4 m of one line (the BAG outlines jog by a few decimetres at the staircases)
    const N = r.length, near = (p: number[], a: number[], c: number[]) => Math.abs((p[0] - a[0]) * (c[1] - a[1]) - (p[1] - a[1]) * (c[0] - a[0])) / Math.hypot(c[0] - a[0], c[1] - a[1]);
    for (let i = 0; i < N; i++) {
      let j = i + 1;
      while (j + 1 < i + N && Array.from({length: j + 1 - i}, (_, t) => r[(i + t) % N]).every(p => near(p, r[i], r[(j + 1) % N]) < 0.4)) j++;
      // only maximal runs: the run must not extend backwards either
      const prev = r[(i - 1 + N) % N];
      if (near(prev, r[i], r[j % N]) < 0.4 && Math.hypot(prev[0] - r[i][0], prev[1] - r[i][1]) > 0.01 && j - i < N - 1) continue;
      const a = r[i], c = r[j % N], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const corner = corners && L > 7.5 && L < 9.5;
      if (!corner && (L < 10 || L > 32 || (L > 17 && L < 20))) continue;
      const u: P2 = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
      let n: P2 = [u[1], -u[0]];
      if (inRing(r, mx + n[0] * 0.5, mz + n[1] * 0.5)) n = [-n[0], -n[1]];
      if (inBlock(mx + n[0] * 3, mz + n[1] * 3) || inPand(mx + n[0] * 3, mz + n[1] * 3)) continue; // court or neighbour
      // a: the viewer's left, facing the wall from the street (direction n.z, -n.x)
      const [A, B] = (c[0] - a[0]) * n[1] - (c[1] - a[1]) * n[0] > 0 ? [a, c] : [c, a];
      const half = L < 20, f = L / (corner ? CORNER : half ? HALF : MODULE);
      // the outline's jogs along the run (s from A): a window may not straddle one (it would hang past its wall's edge)
      const ua: P2 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
      const jogs = Array.from({length: j - i - 1}, (_, t) => r[(i + 1 + t) % N]).map(p => (p[0] - A[0]) * ua[0] + (p[1] - A[1]) * ua[1]);
      const clearOfJogs = (b: Bay) => b.k !== 'w' || !jogs.some(q => q > b.s0 - 0.1 && q < b.s1 + 0.1);
      fronts.push({
        tag: `p${k}-${i}`, a: [A[0], A[1]], b: [B[0], B[1]], n, levels: VH_LV, dormers: [],
        bays: (corner ? (Math.abs(n[1]) > Math.abs(n[0]) ? CORNER_N : CORNER_E) : half ? HALF_BAYS : BAYS).map(b => (b.k === 'w' || b.k === 'd' ? {...b, s0: b.s0 * f, s1: b.s1 * f} : b)).filter(clearOfJogs),
        gablets: (corner ? [] : half ? [7.3] : STAIRS).map(s => ({s: s * f, w: 3.2, rise: 1.8, ped: 0.8, brick: true})),
      });
    }
  });
  const others = src.complexRings.filter(r => !src.nativeRings.some(m => m.length === r.length && m[0][0] === r[0][0] && m[0][1] === r[0][1]));
  return {
    fronts,
    court: (w: {n: P2; cx: number; cz: number}) => { const x = w.cx + w.n[0] * 3, z = w.cz + w.n[1] * 3; return inBlock(x, z) && !inPand(x, z); },
    seam: (w: {n: P2; cx: number; cz: number}) => others.some(r => inRing(r, w.cx + w.n[0] * 0.6, w.cz + w.n[1] * 0.6)),
  };
}

export const _geometry = geometry;
const PARTS = {west, zuid, oost, noord} as unknown as Record<'west' | 'zuid' | 'oost' | 'noord', Part>;
export function buildVanHallstraatBlock(part: 'west' | 'zuid' | 'oost' | 'noord', b: BuildingTools) {
  const src = PARTS[part];
  const {fronts, court, seam} = geometry(src, part === 'oost');
  buildBazelBlock(b, {src, fronts, court, seam, levels: VH_LV});
}
