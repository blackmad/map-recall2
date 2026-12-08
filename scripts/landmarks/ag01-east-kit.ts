import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {
  bayRow,
  C,
  canalBays,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  isBlockedAlongWall,
  isBlockedOrNarrowWall,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  R5,
  RG,
  RIBBON,
  SASH,
  SHOP,
  type BayOpts,
  type MultiPandSrc,
} from './ag04-north-kit';
import type {Col, FR, OpenOpts} from './modern-front-kit';
import {mergeGableHalves, type Win} from './hand-block-kit';
import {stripCollinearVerticals, type Surface} from './ag06-em-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {levelToCommonGround, snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';

export {
  bayRow,
  C,
  canalBays,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  isBlockedAlongWall,
  isBlockedOrNarrowWall,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  R5,
  RG,
  RIBBON,
  SASH,
  SHOP,
  type BayOpts,
  type MultiPandSrc,
};

/** Full-width ground retail shopfront with upper sash/ribbon rows over [s0, s1]. */
export function shopBay(
  s0: number,
  s1: number,
  upperRows: [number, number][],
  opts: {
    nUpper?: number;
    shopY?: [number, number];
    shopCols?: number;
    margin?: number;
    winW?: number;
    upperOpts?: OpenOpts;
    sideDoorS?: number;
  } = {},
): Win[] {
  const margin = opts.margin ?? 0.55;
  const wTotal = Math.max(1.2, s1 - s0);
  const wins: Win[] = [];
  const sy = opts.shopY ?? [0.20, 3.05];
  if (opts.sideDoorS !== undefined) {
    wins.push({s: opts.sideDoorS, w: 0.90, y: [0.15, 2.75], o: DOOR(C.dark)});
    const leftSide = opts.sideDoorS - s0 < (s1 - s0) / 2;
    const shopS0 = leftSide ? opts.sideDoorS + 0.65 : s0 + 0.35;
    const shopS1 = leftSide ? s1 - 0.35 : opts.sideDoorS - 0.65;
    if (shopS1 - shopS0 >= 0.9) {
      const sw = shopS1 - shopS0;
      wins.push({s: (shopS0 + shopS1) / 2, w: sw, y: sy, o: SHOP(opts.shopCols ?? Math.min(4, Math.max(1, Math.round(sw / 1.1))))});
    }
  } else {
    const sw = Math.max(0.9, wTotal - margin * 1.4);
    wins.push({s: (s0 + s1) / 2, w: sw, y: sy, o: SHOP(opts.shopCols ?? Math.min(5, Math.max(2, Math.round(sw / 1.1))))});
  }
  const n = opts.nUpper ?? Math.max(1, Math.round((wTotal - 0.7) / 1.9));
  wins.push(...bayRow(s0, s1, n, upperRows, {margin, winW: opts.winW ?? 1.05, sashCols: 2, sashO: opts.upperOpts}));
  return wins;
}

/** Subtle Juliet balcony guardrail in front of upper canal/street windows. */
export function drawJulietRailAt(tools: BuildingTools, F: FR, s: number, y: number, w = 1.15, col: Col = C.charcoal, off = 0) {
  slab(tools, F.f, s, y, w, 0.58, 0.14, col === C.dark ? C.charcoal : col, off - 0.04);
}

/** Variant of prepareEnsembleShell with optional ground levelling and cross-pand vertex snapping. */
export function prepareEnsembleShellCustom(
  raw0: MultiPandSrc,
  opts: {levelGround?: boolean; snapTol?: number | false; weldTol?: number} = {},
): MultiPandSrc {
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const levelled = opts.levelGround && raw0.groundsNAP
    ? levelToCommonGround(dd.surfaces as never, dd.pands, raw0.groundsNAP, 0.55)
    : dd.surfaces;
  const feet = (levelled as Surface[]).map(f => ({
    ...f,
    rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p))),
  }));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const snapped = opts.snapTol === false
    ? split.flat()
    : snapAcrossPands(split.flat() as never, pandOf, typeof opts.snapTol === 'number' ? opts.snapTol : 0.08);
  const welded = weldTJunctions(snapped as never) as Surface[];
  let surfaces = stripCollinearVerticals(welded);
  if (opts.weldTol && opts.weldTol > 0) {
    const tol = opts.weldTol;
    const pts: number[][] = [];
    for (const sf of surfaces) for (const r of sf.rings) for (const p of r) pts.push(p);
    const parent = pts.map((_, i) => i);
    const find = (i: number): number => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const grid = new Map<string, number[]>(), c = (v: number) => Math.floor(v / tol);
    pts.forEach((p, i) => { const g = `${c(p[0])},${c(p[1])},${c(p[2])}`; (grid.get(g) ?? grid.set(g, []).get(g)!).push(i); });
    pts.forEach((p, i) => {
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        for (const j of grid.get(`${c(p[0]) + dx},${c(p[1]) + dy},${c(p[2]) + dz}`) ?? []) {
          if (j > i && Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1], p[2] - pts[j][2]) <= tol) parent[find(i)] = find(j);
        }
      }
    });
    const sums = new Map<number, [number, number, number, number]>();
    pts.forEach((p, i) => {
      const r = find(i), cur = sums.get(r) ?? [0, 0, 0, 0];
      cur[0] += p[0]; cur[1] += p[1]; cur[2] += p[2]; cur[3]++;
      sums.set(r, cur);
    });
    const avg = new Map<number, number[]>();
    for (const [r, [sx, sy, sz, n]] of sums) avg.set(r, [+(sx / n).toFixed(4), +(sy / n).toFixed(4), +(sz / n).toFixed(4)]);
    let k = 0;
    surfaces = surfaces.map(sf => ({...sf, rings: sf.rings.map(r => r.map(() => avg.get(find(k++))!))}));
  }
  return {...raw0, surfacePand: pandOf, surfaces};
}
