import type {BuildingTools} from './cultural-builders';
import {setSink, slab} from './nearbar-kit';
import {
  buildHandBlock,
  longBand,
  roofSlope,
  type Front,
  type P2,
  type Seg,
  type Win,
  type Zone,
} from './hand-block-kit';
import type {Col, FR, OpenOpts} from './modern-front-kit';
import {
  C,
  DOOR,
  drawGableTrim,
  drawStoop,
  isBlockedAlongWall,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  RIBBON,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag06-em-kit';

export {
  C,
  DOOR,
  drawGableTrim,
  drawStoop,
  isBlockedAlongWall,
  longBand,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  RIBBON,
  SASH,
  SHOP,
  slab,
  type Front,
  type MultiPandSrc,
  type P2,
  type Seg,
  type Win,
  type Zone,
};

export type BayRowOpts = {
  /** Number of window bays across the segment. */
  bays: number;
  /** Which bay index (0-based) holds the entrance door; defaults to 0. */
  doorBay?: number;
  /** Wall colour above ground/plinth. */
  wallCol: Col;
  /** Ground/plinth colour (defaults to C.plinth for souterrain, or same as wallCol if null). */
  baseCol?: Col;
  /** Height of ground/plinth colour band (e.g. 1.35 for souterrain, 3.25 for shopfront, 0 for none). */
  baseH?: number;
  /** Souterrain height (0 = flush street entrance/shopfront; >0 = raised bel-etage & stoop). */
  souterrainH?: number;
  /** Ground-floor style: 'residential' | 'shop' | 'carriage'. */
  ground?: 'residential' | 'shop' | 'carriage';
  /** Upper storey [y0, y1] ranges (excluding ground). */
  rows: [number, number][];
  /** Ground/bel-etage window [y0, y1] range. */
  groundY?: [number, number];
  /** Sash columns per window (default 2). */
  cols?: number;
  /** Door backing colour (default C.dark). */
  doorBack?: Col;
  /** Horizontal inset from seg ends (default 0.35 m). */
  pad?: number;
  /** Optional custom window width override. */
  winW?: number;
  /** Extra windows appended to this segment. */
  extraWins?: Win[];
};

/** Build a clean multi-bay Amsterdam canal or street house segment over `[s0, s1]`. */
export function houseSeg(s0: number, s1: number, opts: BayRowOpts): Seg {
  const pad = opts.pad ?? 0.35;
  const span = Math.max(1.2, s1 - s0 - pad * 2);
  const bays = Math.max(1, opts.bays);
  const dx = span / bays;
  const w = opts.winW ?? Math.max(0.45, Math.min(1.25, dx - 0.42));
  const doorBay = Math.min(bays - 1, Math.max(0, opts.doorBay ?? 0));
  const souterrainH = opts.souterrainH ?? 0;
  const groundMode = opts.ground ?? 'residential';
  const baseH = opts.baseH ?? (groundMode === 'shop' ? 3.25 : souterrainH > 0 ? souterrainH : 0);
  const baseCol = opts.baseCol ?? (groundMode === 'shop' ? C.charcoal : C.plinth);

  const bands: [number, Col][] = baseH > 0.1 && baseCol !== opts.wallCol
    ? [[baseH, baseCol], [99, opts.wallCol]]
    : [[99, opts.wallCol]];

  const wins: Win[] = [];
  const bayCs = Array.from({length: bays}, (_, i) => s0 + pad + (i + 0.5) * dx);
  const doorBack = opts.doorBack ?? C.dark;
  const cols = opts.cols ?? 2;

  if (groundMode === 'shop') {
    const doorS = bayCs[doorBay];
    const doorW = Math.min(1.05, Math.max(0.65, dx - 0.32));
    wins.push({s: doorS, w: doorW, y: [0.25, 2.75], o: DOOR(doorBack)});
    // Group remaining contiguous bays into shop display windows (or single bays if narrow)
    let i = 0;
    while (i < bays) {
      if (i === doorBay) {
        i++;
        continue;
      }
      let j = i;
      while (j + 1 < bays && j + 1 !== doorBay) j++;
      const sc = (bayCs[i] + bayCs[j]) / 2;
      const sw = Math.max(0.55, Math.min(3.8, (j - i + 1) * dx - 0.38));
      const shopCols = Math.min(4, Math.max(1, Math.round(sw / 0.95)));
      wins.push({s: sc, w: sw, y: opts.groundY ?? [0.40, 2.85], o: SHOP(shopCols)});
      i = j + 1;
    }
  } else if (groundMode === 'carriage') {
    const doorW = Math.min(2.4, Math.max(1.2, span * 0.45));
    wins.push({s: s0 + (s1 - s0) * 0.38, w: doorW, y: [0.20, 2.70], o: {...DOOR(doorBack), cols: 2, bars: [2.05]}});
    if (s1 - s0 > 4.2) {
      wins.push({s: s0 + (s1 - s0) * 0.78, w: Math.min(1.05, span * 0.22), y: [0.25, 2.65], o: DOOR(doorBack)});
    }
  } else if (souterrainH > 0.2) {
    // Raised bel-etage over souterrain
    const belY: [number, number] = opts.groundY ?? [souterrainH + 0.45, souterrainH + 3.05];
    const doorY: [number, number] = [souterrainH + 0.25, souterrainH + 3.05];
    const souY: [number, number] = [0.28, Math.max(0.85, souterrainH - 0.22)];
    for (let i = 0; i < bays; i++) {
      const s = bayCs[i];
      if (i === doorBay) {
        wins.push({s, w: Math.min(w, 1.15), y: doorY, o: DOOR(doorBack)});
        if (souY[1] - souY[0] >= 0.45) {
          wins.push({s, w: Math.min(w, 1.05), y: souY, o: DOOR(doorBack)});
        }
      } else {
        wins.push({s, w, y: belY, o: SASH(cols)});
        if (souY[1] - souY[0] >= 0.45) {
          wins.push({s, w: Math.min(w, 1.05), y: souY, o: SASH(cols)});
        }
      }
    }
  } else {
    // Flush residential ground floor
    const gY: [number, number] = opts.groundY ?? [0.45, 2.85];
    for (let i = 0; i < bays; i++) {
      const s = bayCs[i];
      if (i === doorBay) {
        wins.push({s, w: Math.min(w, 1.05), y: [0.25, 2.75], o: DOOR(doorBack)});
      } else {
        wins.push({s, w, y: gY, o: SASH(cols)});
      }
    }
  }

  // Upper storeys
  for (const s of bayCs) {
    for (const y of opts.rows) {
      wins.push({s, w, y, o: SASH(cols)});
    }
  }

  if (opts.extraWins?.length) wins.push(...opts.extraWins);
  return {s: [s0, s1], bands, wins};
}

/** Draw an overhanging shop fascia + optional awning canopy across `[s0, s1]`. */
export function drawShopFascia(
  tools: BuildingTools,
  F: FR,
  s0: number,
  s1: number,
  y = 3.0,
  col: Col = C.charcoal,
  awningCol?: Col,
  off = 0,
) {
  const sc = (s0 + s1) / 2;
  const w = Math.max(0.8, s1 - s0 - 0.25);
  slab(tools, F.f, sc, y, w, 0.34, 0.24, col, off - 0.04);
  if (awningCol) {
    slab(tools, F.f, sc, y - 0.42, Math.max(0.8, w - 0.35), 0.38, 0.85, awningCol, off - 0.04);
  }
}

/** Classical cornice with optional wall-plane offset (`off` shifts back/out without penetrating flat roofs). */
export function drawCornice(
  tools: BuildingTools,
  F: FR,
  s0: number,
  s1: number,
  y0: number,
  y1: number,
  col: Col = C.stone,
  consoles = 0,
  hoistS?: number,
  off = 0,
) {
  if (off === 0) {
    longBand(tools, F, s0 + 0.04, s1 - 0.04, y0, y1, 0.32, col);
  } else {
    const sc = (s0 + s1) / 2;
    const w = Math.max(0.4, s1 - s0 - 0.08);
    slab(tools, F.f, sc, y0, w, Math.max(0.18, y1 - y0), 0.36, col, off - 0.04);
  }
  if (consoles > 0) {
    const step = (s1 - s0) / consoles;
    for (let k = 0; k < consoles; k++) {
      slab(tools, F.f, s0 + (k + 0.5) * step, y0 - 0.38, 0.22, 0.42, 0.30, col, off - 0.06);
    }
  }
  if (hoistS !== undefined) {
    slab(tools, F.f, hoistS, y1 + 0.04, 0.16, 0.16, 0.95, C.walnut, off - 0.06);
  }
}

/** Temporarily apply `setSink` around recessed ornament calls without pushing roofs or unrelated cornices. */
export function withSink(sink: number, fn: () => void) {
  setSink(sink, true);
  try {
    fn();
  } finally {
    setSink(0);
  }
}

/** Seal narrow (< 1 m) gaps between adjacent segments so party-wall steps stay closed. */
function closeFrontGaps(fronts: Front[]): Front[] {
  return fronts.map(F => {
    const segs = [...F.segs].sort((a, b) => a.s[0] - b.s[0]);
    const filled: Seg[] = [];
    for (const seg of segs) {
      const prev = filled[filled.length - 1];
      if (prev && seg.s[0] - prev.s[1] > 0.01 && seg.s[0] - prev.s[1] < 1.0) {
        filled.push({s: [prev.s[1], seg.s[0]], bands: prev.bands, wins: []});
      }
      filled.push(seg);
    }
    return {...F, segs: filled};
  });
}

/** Shared zoned rear/courtyard wall rule for AG04 Spiegelbuurt blocks. */
export function ag04Zoned(src: MultiPandSrc, wallCol: Col = C.brick) {
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.yt < 5.0 || (w.yb > 1.0 && w.len < 4.5) || isBlockedAlongWall(src.surfaces, w);
  const zoned = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [3.85, 6.25], pitch: 2.7, w: 0.92, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 9.8) rows.push({y: [6.95, 9.15], pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 12.6) rows.push({y: [9.85, 11.65], pitch: 2.7, w: 0.85, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, w.yb > 11.0 ? C.stone : wallCol]], rows};
  };
  return {isPlain, zoned};
}

/** Run `buildHandBlock` with shared AG04 Spiegelbuurt defaults. */
export function buildAg04Ensemble(
  b: BuildingTools,
  src: MultiPandSrc,
  fronts: Front[],
  opts?: {wall?: Col; setbackAbove?: number; wallFor?: (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => Col},
) {
  const {isPlain, zoned} = ag04Zoned(src, opts?.wall ?? C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: closeFrontGaps(fronts),
    wall: opts?.wall ?? C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: opts?.setbackAbove ?? 11.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    ...(opts?.wallFor ? {wallFor: opts.wallFor} : {}),
    zoned,
    plain: isPlain,
  });
}

/** Compute door s-centre for a given bay index in `houseSeg`. */
export function bayCentre(s0: number, s1: number, bays: number, bayIdx: number, pad = 0.35): number {
  const span = Math.max(1.2, s1 - s0 - pad * 2);
  return s0 + pad + (bayIdx + 0.5) * (span / Math.max(1, bays));
}
