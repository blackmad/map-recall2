import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, roofSlope, type Front, type P2, type Surface, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';

/** Shared palette mapping for AG06 canal & street ensembles. */
export const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  walnut: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

export type EnsembleSource = {
  surfaces: Surface[];
  nativeRing: number[][];
  nativeRings: number[][][];
  surfacePand: number[];
  bagId: string;
  extraBagIds: string[];
};

export const SASH = (cols = 2, back?: Col): OpenOpts => ({
  depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05], ...(back ? {back} : {}),
});

export const DOOR = (back: Col = C.walnut): OpenOpts => ({
  depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back,
});

export const SHOP = (cols = 3, back?: Col): OpenOpts => ({
  depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15], ...(back ? {back} : {}),
});

export const norm2 = (x: number, z: number): P2 => {
  const L = Math.hypot(x, z) || 1;
  return [x / L, z / L];
};

/** Standard 3DBAG multi-pand shell cleanup pipeline used by canal ensembles. */
export function prepareEnsembleShell(raw0: EnsembleSource, snapTol = 0.08): EnsembleSource & {surfacePand: number[]} {
  const dd = dropDoubledWalls(raw0.surfaces as never, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  return {
    ...raw0,
    surfacePand: pandOf,
    surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf, snapTol) as never) as never,
  };
}

/** Standard buildHandBlock invocation with clay pantile pitched roofs and dark flat rear decks. */
export function finishEnsemble(
  b: BuildingTools,
  src: EnsembleSource,
  fronts: Front[],
  isPlain: (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => boolean,
  zoneForWall: (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => Zone | null,
  wall: Col = C.brick,
) {
  buildHandBlock(b, {
    src: src as never,
    fronts,
    wall,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: wall,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}

/** Add a projecting white/stone crowning cornice along s0..s1, sunk `sink` m into the wall so curved chords stay attached. */
export function cornice(tools: BuildingTools, F: FR, s0: number, s1: number, y0: number, h = 0.55, proj = 0.28, col: Col = C.stone, sink = 0.28) {
  const n = Math.max(1, Math.ceil((s1 - s0) / 12)), step = (s1 - s0) / n;
  for (let k = 0; k < n; k++) {
    const t0 = s0 + k * step, t1 = t0 + step;
    slab(tools, F.f, (t0 + t1) / 2, y0, t1 - t0, h, proj + sink, col, -sink);
  }
}

/** Add a stone stoep with top landing slab and dark iron handrail (uses charcoal brick slot so railings are not audited as window frames). */
export function stoop(tools: BuildingTools, F: FR, sMid: number, w = 2.0, h = 1.15, d = 1.25) {
  slab(tools, F.f, sMid, 0, w, h, d + 0.22, C.plinth, -0.25);
  slab(tools, F.f, sMid, h, w + 0.12, 0.14, d + 0.28, C.stone, -0.25);
  slab(tools, F.f, sMid - w * 0.45, h + 0.14, 0.10, 0.78, d * 0.9, C.charcoal, -0.22);
  slab(tools, F.f, sMid + w * 0.45, h + 0.14, 0.10, 0.78, d * 0.9, C.charcoal, -0.22);
}

/** Add a sandstone-scrolled neck or bell gable crest + loft shutter + hoist beam, sunk 26 cm and proud +32 cm to avoid z-fighting. */
export function neckGable(tools: BuildingTools, F: FR, sg: number, yb: number, yp: number, wg = 2.4, shutterCol: Col = C.charcoal) {
  slab(tools, F.f, sg - wg * 0.44, yb, 0.48, (yp - yb) * 0.56, 0.58, C.stone, -0.26);
  slab(tools, F.f, sg + wg * 0.44, yb, 0.48, (yp - yb) * 0.56, 0.58, C.stone, -0.26);
  slab(tools, F.f, sg, yp - 0.45, Math.min(1.8, wg * 0.72), 0.52, 0.58, C.stone, -0.26);
  slab(tools, F.f, sg, yb + 0.55, 0.85, 1.25, 0.48, shutterCol, -0.10);
  slab(tools, F.f, sg, yp + 0.10, 0.16, 0.16, 1.15, C.walnut, -0.26);
}

/** Add a low wrought-iron Juliet balcony rail across the window sill without occluding the sash frame. */
export function julietRail(tools: BuildingTools, F: FR, s: number, y: number, w = 1.15, d = 0.24) {
  slab(tools, F.f, s, y - 0.14, w, 0.38, d + 0.18, C.charcoal, -0.18);
}

/** Add a bold street-level shop/cafe canopy awning. */
export function awning(tools: BuildingTools, F: FR, s0: number, s1: number, y = 3.25, col: Col = C.red) {
  slab(tools, F.f, (s0 + s1) / 2, y, s1 - s0, 0.45, 1.05, col, -0.25);
}
