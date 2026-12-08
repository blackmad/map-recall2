import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {wallInfo, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {
  C,
  drawCornice,
  drawGableTrim,
  drawStoop,
  isBlockedAlongWall,
  isBlockedOrNarrowWall,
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

export const DOOR = (back: Col = C.walnut): OpenOpts => ({
  depth: 0.24,
  edge: 0.08,
  bar: 0.06,
  frame: C.frame,
  bars: [],
  back,
});

export {
  C,
  drawCornice,
  drawGableTrim,
  drawStoop,
  isBlockedAlongWall,
  isBlockedOrNarrowWall,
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
};

export const R4: [number, number] = [12.50, 14.30];
export const R5: [number, number] = [15.10, 16.75];

export interface BayOpts {
  doorIdx?: number | number[];
  shopSpan?: [number, number, number?]; // [s, w, cols]
  groundRows?: [number, number];
  sashCols?: number;
  topCols?: number;
  winW?: number;
  doorCol?: Col;
  sashO?: OpenOpts;
  margin?: number;
  yGroundDoor?: [number, number];
}

/** Generate symmetrical vertical bays of windows/doors/shops over [s0, s1]. */
export function bayRow(
  s0: number,
  s1: number,
  n: number,
  rows: [number, number][],
  opts: BayOpts = {},
): Win[] {
  const margin = opts.margin ?? 0.45;
  const span = Math.max(0.5, s1 - s0 - margin * 2);
  const dx = span / Math.max(1, n);
  const w = Math.min(opts.winW ?? 1.15, dx - 0.36);
  if (w < 0.42) return [];
  const doorSet = new Set(Array.isArray(opts.doorIdx) ? opts.doorIdx : opts.doorIdx !== undefined ? [opts.doorIdx] : []);
  const wins: Win[] = [];
  if (opts.shopSpan) {
    const [ss, sw, cols] = opts.shopSpan;
    wins.push({s: ss, w: sw, y: opts.groundRows ?? [0.35, 2.95], o: SHOP(cols ?? Math.min(3, Math.max(1, Math.round(sw / 0.9))))});
  }
  for (let i = 0; i < n; i++) {
    const s = s0 + margin + (i + 0.5) * dx;
    for (let r = 0; r < rows.length; r++) {
      const y = rows[r];
      const isGround = y[0] < 2.2;
      if (isGround && opts.shopSpan) {
        const [ss, sw] = opts.shopSpan;
        if (Math.abs(s - ss) < sw / 2 + w / 2 + 0.12 && !doorSet.has(i)) continue;
      }
      if (isGround && doorSet.has(i)) {
        const dy: [number, number] = opts.yGroundDoor ?? [y[0] - 0.15, y[1]];
        const doorH = dy[1] - dy[0];
        const doorOpt: OpenOpts = {
          ...DOOR(opts.doorCol ?? C.walnut),
          bars: doorH > 2.45 ? [2.10] : [],
        };
        wins.push({s, w: Math.min(1.08, Math.max(0.78, w)), y: dy, o: doorOpt});
      } else {
        const cols = r === rows.length - 1 && opts.topCols ? opts.topCols : (opts.sashCols ?? 2);
        wins.push({s, w, y, o: opts.sashO ?? SASH(cols)});
      }
    }
  }
  return wins;
}

/** Generate regular canal-house bays by target pitch across [s0, s1]. */
export function canalBays(
  s0: number,
  s1: number,
  pitch: number,
  rows: [number, number][],
  opts: BayOpts = {},
): Win[] {
  const n = Math.max(1, Math.round((s1 - s0 - 0.8) / pitch));
  return bayRow(s0, s1, n, rows, opts);
}

/**
 * Compute per-s plane offset relative to F.extra's area-weighted average plane,
 * so stoops, cornices, balconies, and gable trims sit flush against curved canal walls.
 */
export function frontOutFn(src: MultiPandSrc, F: Front): (s: number) => number {
  const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]) || 1;
  const u: P2 = [(F.b[0] - F.a[0]) / L, (F.b[1] - F.a[1]) / L];
  const entries: {s0: number; s1: number; d: number; area: number}[] = [];
  src.surfaces.forEach((sf, i) => {
    if (sf.type !== 'WallSurface') return;
    const w = wallInfo(src as never, sf as never, i);
    if (!w || w.yb > 1.0) return;
    if (w.f.n[0] * F.n[0] + w.f.n[1] * F.n[1] < 0.97) return;
    const d = (w.cx - F.a[0]) * F.n[0] + (w.cz - F.a[1]) * F.n[1];
    if (Math.abs(d) > 1.2) return;
    const s0 = (w.f.origin[0] - F.a[0]) * u[0] + (w.f.origin[1] - F.a[1]) * u[1];
    if (s0 + w.len < 0.3 || s0 > L - 0.3) return;
    entries.push({s0, s1: s0 + w.len, d, area: w.len * (w.yt - w.yb)});
  });
  const totalArea = entries.reduce((a, e) => a + e.area, 0) || 1;
  const avg = entries.reduce((a, e) => a + e.d * e.area, 0) / totalArea;
  return (s: number) => {
    let best: typeof entries[0] | null = null;
    let bestDist = Infinity;
    for (const e of entries) {
      const dist = s < e.s0 ? e.s0 - s : s > e.s1 ? s - e.s1 : 0;
      if (dist < bestDist) { bestDist = dist; best = e; }
    }
    return best ? best.d - avg : 0;
  };
}

/** Stoop positioned flush to local wall offset `off`. */
export function drawStoopAt(tools: BuildingTools, F: FR, s: number, w = 2.0, h = 1.25, d = 1.35, rail = true, off = 0) {
  slab(tools, F.f, s, 0, w, h, d, C.plinth, off - 0.24);
  slab(tools, F.f, s, h, w + 0.08, 0.14, d + 0.05, C.stone, off - 0.24);
  if (rail) {
    slab(tools, F.f, s - w * 0.45, h + 0.14, 0.08, 0.78, 0.08, C.walnut, off + d - 0.30);
    slab(tools, F.f, s + w * 0.45, h + 0.14, 0.08, 0.78, 0.08, C.walnut, off + d - 0.30);
    slab(tools, F.f, s, h + 0.88, w * 0.94, 0.07, 0.07, C.walnut, off + d - 0.30);
  }
}

/** Cornice positioned flush to local wall offset `off`. */
export function drawCorniceAt(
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
  slab(tools, F.f, (s0 + s1) / 2, y0, Math.max(0.5, s1 - s0 - 0.08), y1 - y0, 0.34, col, off - 0.08);
  if (consoles > 0) {
    const step = (s1 - s0) / consoles;
    for (let k = 0; k < consoles; k++) {
      slab(tools, F.f, s0 + (k + 0.5) * step, y0 - 0.36, 0.22, 0.38, 0.30, col, off - 0.08);
    }
  }
  if (hoistS !== undefined) {
    slab(tools, F.f, hoistS, y1 + 0.04, 0.16, 0.16, 0.95, C.walnut, off - 0.08);
  }
}

/** Neck/bell gable sandstone cheek scrolls, crest pediment, shutter & hoist beam at offset `off`. */
export function drawGableTrimAt(
  tools: BuildingTools,
  F: FR,
  sg: number,
  yb: number,
  wg: number,
  yp: number,
  col: Col = C.stone,
  withShutter = true,
  off = 0,
) {
  slab(tools, F.f, sg - wg * 0.42, yb, 0.46, Math.max(0.4, (yp - yb) * 0.55), 0.28, col, off - 0.06);
  slab(tools, F.f, sg + wg * 0.42, yb, 0.46, Math.max(0.4, (yp - yb) * 0.55), 0.28, col, off - 0.06);
  slab(tools, F.f, sg, yp - 0.50, Math.min(wg * 0.72, 1.55), 0.52, 0.28, col, off - 0.06);
  if (withShutter) {
    slab(tools, F.f, sg, yb + 0.55, 0.85, Math.min(1.25, Math.max(0.65, yp - yb - 1.2)), 0.16, C.charcoal, off - 0.04);
  }
  slab(tools, F.f, sg, yp + 0.05, 0.16, 0.16, 0.95, C.walnut, off - 0.06);
}

/** Stepped gable coping tiers + hoist beam. */
export function drawStepGableAt(
  tools: BuildingTools,
  F: FR,
  sg: number,
  yb: number,
  wg: number,
  yp: number,
  col: Col = C.stone,
  steps = 3,
  off = 0,
) {
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const y = yb + t * (yp - yb);
    const w = wg * (1 - t * 0.65);
    slab(tools, F.f, sg, y - 0.18, w, 0.34, 0.26, col, off - 0.08);
  }
  slab(tools, F.f, sg, yp + 0.02, 0.16, 0.16, 0.90, C.walnut, off - 0.08);
}

/** Projecting box/canted bay window (`erker`). */
export function drawOrielAt(
  tools: BuildingTools,
  F: FR,
  s: number,
  y0: number,
  y1: number,
  w: number,
  d = 0.65,
  wallCol: Col = C.stone,
  frameCol: Col = C.flatRoof,
  off = 0,
) {
  const glassCol = frameCol === C.frame ? C.flatRoof : frameCol;
  slab(tools, F.f, s, y0, w + 0.16, 0.28, d + 0.08, wallCol, off - 0.08);
  slab(tools, F.f, s, y0 + 0.28, w, y1 - y0 - 0.50, d, wallCol, off - 0.08);
  slab(tools, F.f, s, y0 + 0.40, w - 0.36, Math.max(0.8, y1 - y0 - 0.85), d + 0.04, glassCol, off + 0.02);
  slab(tools, F.f, s, y1 - 0.22, w + 0.18, 0.24, d + 0.10, wallCol, off - 0.08);
}

/** Projecting balcony deck with stone brackets and iron balustrade. */
export function drawBalconyAt(
  tools: BuildingTools,
  F: FR,
  s: number,
  y: number,
  w: number,
  d = 0.80,
  deckCol: Col = C.stone,
  railCol: Col = C.charcoal,
  off = 0,
) {
  const safeRail = railCol === C.dark ? C.charcoal : railCol;
  slab(tools, F.f, s, y, w, 0.20, d, deckCol, off - 0.08);
  slab(tools, F.f, s - w * 0.38, y - 0.34, 0.22, 0.34, d * 0.72, deckCol, off - 0.08);
  slab(tools, F.f, s + w * 0.38, y - 0.34, 0.22, 0.34, d * 0.72, deckCol, off - 0.08);
  slab(tools, F.f, s, y + 0.20, w - 0.08, 0.78, 0.07, safeRail, off + d - 0.15);
  slab(tools, F.f, s - w * 0.46, y + 0.20, 0.07, 0.78, d - 0.10, safeRail, off - 0.04);
  slab(tools, F.f, s + w * 0.46, y + 0.20, 0.07, 0.78, d - 0.10, safeRail, off - 0.04);
}

/** Horizontal sandstone speklagen courses across [s0, s1]. */
export function drawSpeklagenAt(tools: BuildingTools, F: FR, s0: number, s1: number, ys: number[], col: Col = C.stone, off = 0) {
  const w = Math.max(0.4, s1 - s0 - 0.12);
  const sc = (s0 + s1) / 2;
  for (const y of ys) {
    slab(tools, F.f, sc, y, w, 0.18, 0.24, col, off - 0.08);
  }
}

/** Classical entrance portal surround & pediment. */
export function drawPortalAt(tools: BuildingTools, F: FR, s: number, y0: number, y1: number, w = 1.65, col: Col = C.stone, off = 0) {
  slab(tools, F.f, s - w * 0.46, y0, 0.24, y1 - y0, 0.22, col, off - 0.08);
  slab(tools, F.f, s + w * 0.46, y0, 0.24, y1 - y0, 0.22, col, off - 0.08);
  slab(tools, F.f, s, y1, w + 0.36, 0.32, 0.28, col, off - 0.08);
  slab(tools, F.f, s, y1 + 0.32, w * 0.75, 0.26, 0.26, col, off - 0.08);
}

/** Shopfront fascia / canopy awning across [s0, s1]. */
export function drawAwningAt(tools: BuildingTools, F: FR, s: number, y: number, w: number, d = 0.85, col: Col = C.charcoal, off = 0) {
  slab(tools, F.f, s, y, w, 0.36, d, col === C.dark ? C.charcoal : col, off - 0.08);
}

/** Standard rear/courtyard zone builder for canal houses. */
export function defaultCanalZone(
  src: MultiPandSrc,
  extraPlain?: (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) => boolean,
  defaultCol: Col = C.brick,
) {
  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w) || (extraPlain ? extraPlain(w) : false);
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.75, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yb < 2.0 && w.yt > 4.2) rows.unshift({y: RG, pitch: 2.75, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.75, w: 0.90, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 12.8) rows.push({y: R3, pitch: 2.75, w: 0.88, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, defaultCol]], rows};
  };
  return {isPlain, zoneForWall};
}
