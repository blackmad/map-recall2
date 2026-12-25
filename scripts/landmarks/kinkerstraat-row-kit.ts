import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type FR, type OpenOpts} from './modern-front-kit';
import type {P2, Src, Win, Zone} from './hand-block-kit';

/** Snap 3DBAG wall feet (< 1.6 m above median datum) down to y = 0 so every shopfront stands on a full street wall. */
export function groundSnapSrc(raw: Src): Src {
  return {
    ...raw,
    surfaces: raw.surfaces.map(s => {
      if (s.type !== 'WallSurface') return s;
      return {...s, rings: s.rings.map(r => r.map(p => (p[1] < 1.6 ? [p[0], 0, p[2]] : p)))};
    }),
  };
}

/** Blocked white voussoirs (left springer, keystone, right springer) 11-12 cm proud of a window head (zero z-fight). */
export function blockedHead(b: BuildingTools, F: FR, s: number, w: number, yHead: number, white: Col = 'stone') {
  slab(b, F.f, s, yHead + 0.06, 0.24, 0.34, 0.12, white, 0);
  slab(b, F.f, s - w / 2 + 0.12, yHead + 0.04, 0.22, 0.24, 0.11, white, 0);
  slab(b, F.f, s + w / 2 - 0.12, yHead + 0.04, 0.22, 0.24, 0.11, white, 0);
}

/** Stepped or pointed gable crown standing over the cornice with white stone coping & attic recess (zero coplanar overlap). */
export function gableCrown(
  b: BuildingTools, F: FR, c: number, w: number, y0: number, h: number,
  col: Col, white: Col = 'stone', roof: Col = 'slate', stepped = true, out = 0,
) {
  const tiers = stepped ? 4 : 5;
  for (let i = 0; i < tiers; i++) {
    const f0 = i / tiers, f1 = (i + 1) / tiers;
    const tw = w * (1 - f0 * 0.78), ty = y0 + f0 * h, th = (f1 - f0) * h;
    slab(b, F.f, c, ty, tw, th, 0.36, col, -0.24 + out);
    slab(b, F.f, c, ty + th - 0.08, tw + 0.14, 0.12, 0.42, white, -0.18 + out);
  }
  slab(b, F.f, c, y0 + h, 0.42, 0.42, 0.4, white, -0.18 + out);
  slab(b, F.f, c, y0 + 0.35, 1.0, 1.3, 0.08, white, 0.18 + out);
  slab(b, F.f, c, y0 + 0.45, 0.78, 1.1, 0.06, roof, 0.26 + out);
}

/** White pediment roof dormer standing on the roof edge over the cornice. */
export function pedimentDormer(b: BuildingTools, F: FR, c: number, y0: number, white: Col = 'stone', roof: Col = 'slate') {
  slab(b, F.f, c, y0, 1.55, 1.8, 0.9, white, -0.65);
  slab(b, F.f, c, y0 + 1.8, 1.85, 0.22, 1.05, white, -0.65);
  slab(b, F.f, c, y0 + 2.02, 1.05, 0.3, 0.95, white, -0.65);
  slab(b, F.f, c, y0 + 0.2, 1.0, 1.35, 0.08, roof, 0.25);
}

/** Flat-topped box dormer (or brick wall dormer) above the cornice. */
export function boxDormer(b: BuildingTools, F: FR, c: number, y0: number, w = 2.0, col: Col = 'stone', roof: Col = 'slate') {
  slab(b, F.f, c, y0, w, 1.85, 0.85, col, -0.55);
  slab(b, F.f, c, y0 + 1.85, w + 0.2, 0.18, 0.95, 'stone', -0.55);
  slab(b, F.f, c, y0 + 0.22, Math.max(0.9, w - 0.65), 1.35, 0.08, roof, 0.3);
}

/** Small 1902 balconette (projecting sill slab + dark/white rail) on a centre balcony-axis window. */
export function balconette(b: BuildingTools, F: FR, s: number, y: number, w = 1.45, slabCol: Col = 'stone', railCol: Col = 'slate') {
  slab(b, F.f, s, y - 0.14, w + 0.24, 0.14, 0.45, slabCol, 0);
  slab(b, F.f, s, y + 0.72, w + 0.2, 0.08, 0.08, railCol, 0.37);
  slab(b, F.f, s - w / 2 - 0.06, y, 0.08, 0.78, 0.45, railCol, 0);
  slab(b, F.f, s + w / 2 + 0.06, y, 0.08, 0.78, 0.45, railCol, 0);
}

/** Default zoned handler for inferred rear/flank walls on historic Kinkerstraat rows. */
export function defaultRowZone(wall: Col, frame: Col, upperYs: [number, number][]) {
  const twin: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame, cols: 2, bars: [1.3]};
  return (g: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (g.yb > 13.5) return {bands: [[99, wall]], rows: []};
    const ys: [number, number][] = [[1.1, 2.7], ...upperYs].filter(y => y[1] < g.yt - 0.35);
    const wins: Win[] = [];
    if (g.len >= 2.2) {
      const n = Math.max(1, Math.floor((g.len - 0.6) / 2.7));
      const p = (g.len - 0.6) / n;
      for (let k = 0; k < n; k++) {
        const s = 0.3 + (k + 0.5) * p, w = Math.min(1.1, p - 0.7);
        for (const y of ys) wins.push({s, w, y, o: twin});
      }
    }
    return {bands: [[99, wall]], rows: [], wins};
  };
}

/**
 * A black-painted corner house's side as its photographs show it (Kinkerstraat 31 and 242): white blind panels in the axes
 * nearest the street corner, real windows behind them, a blocked white head over each. `corner` is the front's own end in
 * plan; only the wall piece starting there changes, the pieces further back keep their row.
 */
export function blindCorner(zone: Zone, g: {n: P2; cx: number; cz: number; len: number}, o: {corner: P2; axes: number; blind: number; upperYs: [number, number][]; panel?: Col; white?: Col}): Zone {
  const t: P2 = [g.n[1], -g.n[0]], ends = [-1, 1].map(e => Math.hypot(g.cx + e * t[0] * g.len / 2 - o.corner[0], g.cz + e * t[1] * g.len / 2 - o.corner[1]));
  if (g.len < 4 || Math.min(...ends) > 3.2) return zone;
  const p = (g.len - 0.7) / o.axes, w = Math.min(1.25, p - 0.45), at = (k: number) => { const d = 0.35 + (k + 0.5) * p; return ends[0] < ends[1] ? d : g.len - d; };
  const wins = Array.from({length: o.axes}, (_, k) => o.upperYs.map((y): Win => ({s: at(k), w, y, o: k < o.blind ? {depth: 0.07, back: o.panel ?? 'stone', edge: 0} : {depth: 0.18, edge: 0.07, bar: 0.05, frame: 'frame', cols: 2, bars: [1.3]}}))).flat();
  return {...zone, wins: [...(zone.wins ?? []).filter(x => x.y[0] < 3), ...wins], extra: (b, F, wg) => {
    zone.extra?.(b, F, wg);
    for (let k = 0; k < o.axes; k++) for (const y of o.upperYs) blockedHead(b, F, at(k), w, y[1], o.white ?? 'stone');
  }};
}
