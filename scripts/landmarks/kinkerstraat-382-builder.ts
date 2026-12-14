import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {groundSnapSrc} from './kinkerstraat-row-kit';
import source from './kinkerstraat-382-footprints.json';

/**
 * Kinkerstraat 382 (1914 Kinkerbrug bridge-keeper's house / brugwachtershuisje): dark red-brown brick pavilion on
 * the Kostverlorenvaart with wrap-around white-mullioned horizontal control windows and broad cantilevered roof canopy.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2025-07-31 & 2025-09-26).
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  brick: 'brick', darkBrick: 'greyBrick', white: 'stone', roof: 'slate',
} as const satisfies Record<string, Col>;

const RIBBON: OpenOpts = {depth: 0.16, edge: 0.06, bar: 0.04, frame: C.white, cols: 4, bars: [0.85]};

function makeFront(tag: string, a: P2, b: P2, winW: number, cols: number): Front {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const u: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const n: P2 = [-u[1], u[0]];
  const wins: Win[] = [{s: len / 2, w: winW, y: [2.15, 3.75], o: {...RIBBON, cols}}];
  return {
    tag, a, b, n,
    segs: [{s: [0, len], bands: [[4.45, C.brick], [99, C.roof]], wins}],
    extra: (bTools, F) => {
      slab(bTools, F.f, len / 2, 4.35, len + 0.35, 0.22, 0.72, C.white, -0.14);
    },
  };
}

const W01 = makeFront('w01-215', [-4.38, -0.04], [0.09, 3.16], 3.5, 4);
const W02 = makeFront('w02-23', [2.64, -1.47], [-2.44, -3.56], 3.4, 4);
const W03 = makeFront('w03-299', [-2.44, -3.56], [-4.38, -0.04], 2.5, 3);

export function buildKinkerstraat382(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01, W02, W03], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 5.5,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
  });
}
