import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {type Front, type P2, type Seg, type Win, type Zone} from './hand-block-kit';

/** Orientation-safe wrapper around frontOutFn when a Front's a->b opposes hand-block-kit's tangent. */
export function frontOutFn(src: MultiPandSrc, F: Front): (s: number) => number {
  const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]) || 1;
  const ux = (F.b[0] - F.a[0]) / L;
  const uz = (F.b[1] - F.a[1]) / L;
  if (ux * F.n[1] + uz * -F.n[0] >= 0) return baseFrontOutFn(src, F);
  const flipped = baseFrontOutFn(src, {...F, a: F.b, b: F.a});
  return (s: number) => flipped(L - s);
}
import {
  bayRow as baseBayRow,
  C as BASE_C,
  canalBays,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  drawTurretAt,
  frontOutFn as baseFrontOutFn,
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
  safeBayRow,
  SASH,
  SHOP,
  type BayOpts,
  type MultiPandSrc,
} from './ag03-north-kit';
import {drawJulietRailAt, prepareEnsembleShellCustom, shopBay} from './ag01-east-kit';

export const C = {
  ...BASE_C,
  copper: 'copper',
  gold: 'gold',
} as const satisfies Record<string, Col>;

/** Extended AF08 bayRow supporting `frame` and `back` shorthand without losing sash/door defaults. */
export function bayRow(
  s0: number,
  s1: number,
  n: number,
  rows: [number, number][],
  opts: BayOpts & {frame?: Col; back?: Col} = {},
): Win[] {
  const {frame, back, ...rest} = opts;
  const sashO = frame ? {...SASH(opts.sashCols ?? 2), ...opts.sashO, frame} : opts.sashO;
  return baseBayRow(s0, s1, n, rows, {
    ...rest,
    ...(sashO ? {sashO} : {}),
    ...(back ? {doorCol: back} : {}),
  });
}

export {
  canalBays,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawDormerAt,
  drawGableTrimAt,
  drawJulietRailAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  drawTurretAt,
  frontOutFn as baseFrontOutFn,
  isBlockedAlongWall,
  isBlockedOrNarrowWall,
  norm2,
  prepareEnsembleShell,
  prepareEnsembleShellCustom,
  R1,
  R2,
  R3,
  R4,
  R5,
  RG,
  RIBBON,
  safeBayRow,
  SASH,
  SHOP,
  shopBay,
  type BayOpts,
  type MultiPandSrc,
};

export const AF08_MATERIAL_OVERRIDES: Record<string, string> = {
  brick: '#654c44',
  red: '#7c4434',
  greyBrick: '#2e3033',
  stone: '#e5dfd2',
  concrete: '#8e9296',
  frame: '#efeae0',
  dark: '#202327',
  bronze: '#3e2c23',
  ochre: '#8e4a38',
  slate: '#414448',
  copper: '#4e7d6c',
  gold: '#d4a64a',
};

export const AF08_SLOT_TAGS = {
  brick: {slot: 'brick', measured: '#654c44', why: 'Zuiderkerkbuurt and Kloveniersburgwal brown historic brickwork'},
  red: {slot: 'brick', measured: '#7c4434', why: 'warm red-brown brickwork of Nieuwmarkt and Sint Antoniesbreestraat'},
  greyBrick: {slot: 'brick', measured: '#2e3033', why: 'deep charcoal painted canal and street facades'},
  stone: {slot: 'stucco', measured: '#e5dfd2', why: 'sandstone gables, cornices, stoops, portals and stuccoed facades'},
  concrete: {slot: 'stucco', measured: '#8e9296', why: 'grey stone souterrains, plinths and concrete lintels'},
  frame: {slot: 'frame', measured: '#efeae0', why: 'white multipane sashes, shopfront frames and dormers'},
  dark: {slot: 'frame', measured: '#202327', why: 'dark entrance doors, shutters and ironwork'},
  bronze: {slot: 'paint', measured: '#3e2c23', why: 'dark walnut timber doors, hoist beams and shop fascias'},
  ochre: {slot: 'roofTile', measured: '#8e4a38', why: 'terracotta pantile roof slopes'},
  slate: {slot: 'bitumen', measured: '#414448', why: 'dark slate mansards and flat bitumen roof decks'},
  copper: {slot: 'paint', measured: '#4e7d6c', why: 'patinated green copper dormers and turret roofs'},
  gold: {slot: 'paint', measured: '#d4a64a', why: 'gilded signage and decorative crest accents'},
  glass: {slot: 'glass', why: 'multipane sashes and glazed shopfronts'},
} as const;

/** Build a townhouse segment over [s0, s1] with ground door + windows + upper sash rows. */
export function houseSeg(
  s0: number,
  s1: number,
  bands: [number, Col][],
  upperRows: [number, number][],
  opts: {
    nBays?: number;
    doorIdx?: number | number[];
    groundY?: [number, number];
    doorY?: [number, number];
    sashCols?: number;
    topCols?: number;
    winW?: number;
    margin?: number;
    sashO?: OpenOpts;
    doorCol?: Col;
    extraWins?: Win[];
  } = {},
): Seg {
  const n = opts.nBays ?? Math.max(1, Math.round((s1 - s0 - 0.6) / 1.85));
  const gy = opts.groundY ?? [0.85, 3.15];
  const wins = bayRow(s0, s1, n, [gy, ...upperRows], {
    doorIdx: opts.doorIdx ?? 0,
    yGroundDoor: opts.doorY ?? [0.25, gy[1]],
    sashCols: opts.sashCols ?? 2,
    topCols: opts.topCols,
    winW: opts.winW ?? 1.05,
    margin: opts.margin ?? 0.45,
    sashO: opts.sashO,
    doorCol: opts.doorCol ?? C.dark,
  });
  if (opts.extraWins) wins.push(...opts.extraWins);
  return {s: [s0, s1], bands, wins};
}

/** Build a shopfront segment over [s0, s1] with retail glazing + upper sash/ribbon rows. */
export function shopSeg(
  s0: number,
  s1: number,
  bands: [number, Col][],
  upperRows: [number, number][],
  opts: {
    nUpper?: number;
    nBays?: number;
    doorIdx?: number;
    shopY?: [number, number];
    shopCols?: number;
    shopBack?: Col;
    margin?: number;
    winW?: number;
    upperOpts?: OpenOpts;
    sideDoorS?: number;
    extraWins?: Win[];
  } = {},
): Seg {
  const nUpper = opts.nUpper ?? opts.nBays;
  const sideDoorS = opts.sideDoorS ?? (
    opts.doorIdx !== undefined && opts.nBays && opts.nBays >= 2
      ? s0 + ((s1 - s0) * (opts.doorIdx + 0.5)) / opts.nBays
      : undefined
  );
  const wins = shopBay(s0, s1, upperRows, {
    ...opts,
    ...(nUpper !== undefined ? {nUpper} : {}),
    ...(sideDoorS !== undefined ? {sideDoorS} : {}),
  });
  if (opts.extraWins) wins.push(...opts.extraWins);
  return {s: [s0, s1], bands, wins};
}

/** Draw a triangular sandstone/brick pedimental gable peak or dormer gablet at s. */
export function drawGablePeakAt(
  tools: BuildingTools,
  F: FR,
  s: number,
  yb: number,
  w: number,
  h: number,
  col: Col = C.stone,
  off = 0,
) {
  slab(tools, F.f, s, yb, w, h * 0.45, 0.24, col, off - 0.06);
  slab(tools, F.f, s, yb + h * 0.45, w * 0.62, h * 0.35, 0.24, col, off - 0.06);
  slab(tools, F.f, s, yb + h * 0.80, w * 0.28, h * 0.22, 0.24, col, off - 0.06);
}

/** Standard courtyard / unmeasured rear wall zoner for AF08 Zuiderkerkbuurt blocks. */
export function defaultZuiderkerkZone(
  src: MultiPandSrc,
  opts: {extraPlain?: (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => boolean; defaultCol?: Col; setbackY?: number; setbackCol?: Col} = {},
) {
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || (opts.extraPlain ? opts.extraPlain(w) : false);
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [3.95, 6.25], pitch: 2.75, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yb < 1.8 && w.yt > 3.8) rows.unshift({y: [1.05, 3.15], pitch: 2.75, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 9.8) rows.push({y: [6.95, 9.05], pitch: 2.75, w: 0.90, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 12.6) rows.push({y: [9.85, 11.65], pitch: 2.75, w: 0.88, o: {...SASH(2), depth: 0.16}});
    const col = opts.setbackY !== undefined && w.yb > opts.setbackY ? (opts.setbackCol ?? C.stone) : (opts.defaultCol ?? C.brick);
    return {bands: [[99, col]], rows};
  };
  return {isPlain, zoneForWall};
}

/** Fill any uncovered s intervals along [0, L] with blank neighbor-matched wall bands, and orient a->b to match hand-block-kit's [n[1], -n[0]] wall tangent. */
export function orientFronts(fronts: Front[]): Front[] {
  return fronts.map(F => {
    const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]);
    if (L < 1e-6) return F;
    const sorted = [...F.segs].sort((p, q) => p.s[0] - q.s[0]);
    const filled: Seg[] = [];
    let cursor = 0;
    for (const seg of sorted) {
      if (seg.s[0] - cursor > 0.01) {
        filled.push({s: [cursor, seg.s[0]], bands: seg.bands, wins: []});
      }
      filled.push(seg);
      cursor = Math.max(cursor, seg.s[1]);
    }
    if (L - cursor > 0.01 && sorted.length > 0) {
      filled.push({s: [cursor, L], bands: sorted[sorted.length - 1].bands, wins: []});
    }
    const ux = (F.b[0] - F.a[0]) / L;
    const uz = (F.b[1] - F.a[1]) / L;
    if (ux * F.n[1] + uz * -F.n[0] >= 0) return {...F, segs: filled};
    const origExtra = F.extra;
    return {
      ...F,
      a: F.b,
      b: F.a,
      segs: filled.reverse().map(seg => ({
        ...seg,
        s: [L - seg.s[1], L - seg.s[0]] as [number, number],
        wins: seg.wins.map(w => ({...w, s: L - w.s})),
      })),
      ...(origExtra
        ? {
            extra: (tools, fr) =>
              origExtra(tools, {
                f: {
                  origin: [fr.f.origin[0] + fr.f.tangent[0] * L, fr.f.origin[1] + fr.f.tangent[1] * L],
                  tangent: [-fr.f.tangent[0], -fr.f.tangent[1]],
                  n: fr.f.n,
                },
                len: L,
              }),
          }
        : {}),
    };
  });
}
