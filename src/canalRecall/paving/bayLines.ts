/**
 * White paint round the parking bays, read off the aerial photo (lane street-realism, 2026-12-22): the dashed line where
 * the bays meet the road and the lines between two bays. Pure: no IO, no three.js.
 *
 * A painted line is a ridge: brighter than the paving on both sides within a line's width. A white car or a kerb is
 * bright on one side only, or for wider than a line.
 */
export type P2 = readonly [number, number];
/** Along the road's edge: `dash` (1 m on, 1 m off) or `solid`. Between two bays: `dots` (a white brick every other), `points` (one every 1.25 m) or `solid`. */
export const LINE_STYLES = ['dash', 'solid', 'dots', 'points'] as const;
export type LineStyle = typeof LINE_STYLES[number];
export interface BayLinesCell { version: 1; key: string; /** Style (index in LINE_STYLES), then x, y pairs in decimetres from the cell's corner. */ lines: number[][] }
export const BAY_LINES_EXTRACT = 'bay-lines-v1';
export const DASH_M = 1, GAP_M = 1.05, DOT_M = 0.22, DOT_GAP_M = 0.24, POINT_GAP_M = 1.03, LINE_WIDTH_M = 0.12;

/** Samples across a line are `STEP` apart; a ridge is measured against the paving `SIDE` samples off on both sides. */
export const STEP = 0.08, SIDE = 4, REACH_M = 1.04;
const median = (v: number[]): number => { const s = [...v].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

/** One way a line could be painted, held against the photo at its best offset. */
export interface Match {
  /** How much lighter the paint's places are than the paving beside them (for dashes and dots: than their gaps too), as a share of the paving's lightness. */
  is: number;
  /** The best the same pattern does at another offset, where there is no line: the noise. */
  not: number;
  /** Metres left of the line asked about. */
  at: number;
}
export interface Reading { solid: Match; dash: Match; dots: Match; points: Match; light: number; /** Share of the length that looks like bare paving: no car, no deep shadow edge. */ bare: number }

/** `rows[s][o]`: the photo's lightness along the line (every STEP) and across it (from -REACH_M). */
export function readRidge(rows: readonly (readonly number[])[]): Reading | null {
  const n = rows.length, w = rows[0]?.length ?? 0, k = SIDE, m = w - 2 * k;
  if (n < 12 || m < 8) return null;
  // How far a place stands out from both its sides, against its own row, so a line running into shade stays one line;
  // clipped, so a glint on a car is worth no more than paint.
  const v = rows.map(r => { const mid = Math.max(20, median([...r])); return Array.from({ length: m }, (_, j) => Math.max(0, Math.min(0.25, (r[j + k] - Math.max(r[j], r[j + 2 * k])) / mid))); });
  const mean = (o: number) => { let a = 0; for (let s = 0; s < n; s++) a += v[s][o]; return a / n; };
  /** Paint at `duty` of every period: lighter there than in between, at the best phase and period. */
  const beat = (o: number, periods: readonly number[], duty: number) => {
    let best = -1;
    for (const p of periods) {
      const bins = 8, sum = new Array<number>(bins).fill(0), num = new Array<number>(bins).fill(0), on = Math.round(duty * bins);
      for (let s = 0; s < n; s++) { const b = Math.floor((s * STEP / p % 1) * bins); sum[b] += v[s][o]; num[b]++; }
      for (let f = 0; f < bins; f++) { let a = 0, an = 0, b = 0, bn = 0; for (let i = 0; i < bins; i++) { const j = (f + i) % bins; if (i < on) { a += sum[j]; an += num[j]; } else { b += sum[j]; bn += num[j]; } } if (an && bn) best = Math.max(best, a / an - b / bn); }
    }
    return best;
  };
  const match = (score: (o: number) => number): Match => {
    const all = Array.from({ length: m }, (_, o) => score(o)); let at = 0; all.forEach((q, o) => { if (q > all[at]) at = o; });
    return { is: all[at], not: Math.max(...all.filter((_, o) => Math.abs(o - at) > 5)), at: (at + k) * STEP - REACH_M };
  };
  const len = n * STEP, light = median(rows.flatMap(r => [...r])), no: Match = { is: 0, not: 0, at: 0 };
  const bare = rows.filter(r => { const a = median(r.slice(0, k)), b = median(r.slice(w - k)); return Math.abs(a - b) < 0.12 * light && Math.abs(a - light) < 0.18 * light; }).length / n;
  return { solid: match(mean), dash: len >= 4 ? match(o => beat(o, [1.95, 2, 2.05, 2.1, 2.15], 0.5)) : no, dots: match(o => beat(o, [0.4, 0.42, 0.44, 0.46, 0.48, 0.5, 0.52, 0.54], 0.5)), points: len >= 3 ? match(o => beat(o, [1.2, 1.25, 1.3], 0.25)) : no, light, bare };
}
const stands = (m: Match, least: number): boolean => m.is >= least && m.is >= 2.2 * m.not;
/** What the photo shows at a bay's road edge: a style, 'none' on bare paving, null where cars or shade hide it. */
export function edgeStyle(r: Reading, length: number): LineStyle | 'none' | null {
  const { solid, dash } = r;
  // A solid line cut up by parked cars also beats a little: real dashes beat well above the noise and the line itself.
  // Under 7 m three dashes and two parked cars look the same.
  if (length >= 7 && r.light > 85 && dash.is >= 0.05 && dash.is >= 3 * dash.not && dash.is >= 1.15 * solid.is && Math.abs(dash.at) < 0.5) return 'dash';
  if (stands(solid, 0.04) && dash.is < 0.5 * solid.is) return 'solid';
  return r.light > 90 && r.bare > 0.6 && solid.is < 0.02 && dash.is < 0.025 ? 'none' : null;
}
/** The same between two bays; only where no car stands beside the line. */
export function dividerStyle(r: Reading): LineStyle | 'none' | null {
  const { solid, dots, points } = r;
  if (r.light < 80 || r.bare < 0.5) return null;
  if (stands(points, 0.045) && points.is >= 1.8 * solid.is) return 'points';
  if (stands(solid, 0.035)) return dots.is >= 0.5 * solid.is && stands(dots, 0.02) ? 'dots' : dots.is < 0.35 * solid.is ? 'solid' : null;
  return r.light > 90 && r.bare > 0.8 && solid.is < 0.02 && points.is < 0.035 ? 'none' : null;
}
/** Where the line lies that `style` was read from. */
export const offsetOf = (r: Reading, style: LineStyle): number => (style === 'dots' ? r.solid : r[style]).at;

/** Paint and period along a line, metres; a solid line is all paint. */
export const PATTERN: Readonly<Record<LineStyle, readonly [paint: number, period: number]>> = { dash: [DASH_M, DASH_M + GAP_M], solid: [1, 1], dots: [DOT_M, DOT_M + DOT_GAP_M], points: [DOT_M, DOT_M + POINT_GAP_M] };
/**
 * A bay line's vertices carry (metres along the line, BAY_UV + style) as uv, and the paint's shader leaves its gaps out
 * (groundMaterial.ts): one strip of two triangles where nine dots would be nine. All other paint has the position as its
 * uv, never near BAY_UV.
 */
export const BAY_UV = 1e6;
const cumulative = (line: readonly P2[]): number[] => { const c = [0]; for (let i = 1; i < line.length; i++) c.push(c[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); return c; };
/** The part of the line from its first mark to the end of its last, so whole marks lie centred on its length. */
export function wholeMarks(line: readonly P2[], style: LineStyle): P2[] {
  const cum = cumulative(line), len = cum[cum.length - 1], [paint, period] = PATTERN[style];
  if (style === 'solid') return [...line];
  const n = Math.floor((len - paint) / period + 1 + 1e-6);
  if (n < 1) return [];
  const from = (len - (n - 1) * period - paint) / 2, to = len - from;
  const at = (s: number): P2 => { let i = 0; while (i + 2 < line.length && cum[i + 1] < s) i++; const t = (s - cum[i]) / Math.max(1e-9, cum[i + 1] - cum[i]); return [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t]; };
  return [at(from), ...line.filter((_, i) => cum[i] > from + 0.02 && cum[i] < to - 0.02), at(to)];
}
export interface BayLine { style: LineStyle; line: P2[] }
/** Two edges per metre step of every line, with the pattern's uv; `z` is the ground's height plus the paint's lift. */
export function bayLinePaint(lines: readonly BayLine[], z: (x: number, y: number) => number, on: (x: number, y: number) => boolean): { positions: number[]; uvs: number[]; indices: number[] } {
  const m = { positions: [] as number[], uvs: [] as number[], indices: [] as number[] };
  for (const { style, line } of lines) {
    const pts: P2[] = [];
    // The relief bends under a long line: a station every 3 m.
    wholeMarks(line, style).forEach((p, i, all) => { if (i) { const a = all[i - 1], n = Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / 3); for (let k = 1; k < n; k++) pts.push([a[0] + (p[0] - a[0]) * k / n, a[1] + (p[1] - a[1]) * k / n]); } pts.push(p); });
    if (pts.length < 2) continue;
    const mid = pts[pts.length >> 1];
    if (!on(pts[0][0], pts[0][1]) || !on(mid[0], mid[1]) || !on(pts[pts.length - 1][0], pts[pts.length - 1][1])) continue;
    const cum = cumulative(pts), first = m.positions.length / 3, h = (style === 'dots' || style === 'points' ? DOT_M / 2 : LINE_WIDTH_M) / 2, code = BAY_UV + LINE_STYLES.indexOf(style);
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * h, ny = (b[0] - a[0]) / l * h;
      for (const s of [1, -1]) { const x = p[0] + nx * s, y = p[1] + ny * s; m.positions.push(x, y, z(x, y)); m.uvs.push(cum[i], code); }
      if (i) { const v = first + i * 2; m.indices.push(v - 2, v - 1, v, v - 1, v + 1, v); }
    });
  }
  return m;
}
/** The fragment's half: leaves the gaps out, and the marks themselves once a gap is smaller than a pixel or two. */
export const BAY_LINE_GLSL = `if (vBayLine.y > ${(BAY_UV / 2).toFixed(1)}) {
  float bayStyle = floor(vBayLine.y - ${BAY_UV.toFixed(1)} + 0.5);
  vec2 bayMark = bayStyle < 0.5 ? vec2(${PATTERN.dash.map(v => v.toFixed(2)).join(', ')}) : bayStyle < 1.5 ? vec2(1.0) : bayStyle < 2.5 ? vec2(${PATTERN.dots.map(v => v.toFixed(2)).join(', ')}) : vec2(${PATTERN.points.map(v => v.toFixed(2)).join(', ')});
  if (bayMark.x < 0.99 * bayMark.y && (mod(vBayLine.x, bayMark.y) > bayMark.x || fwidth(vBayLine.x) > 0.8 * bayMark.y)) discard;
  // Worn by tyres: a shade under the zebra's white.
  diffuseColor.rgb *= 0.8;
}`;
export function decodeBayLines(cell: BayLinesCell): BayLine[] {
  if (cell.version !== 1) return [];
  const [ci, cj] = cell.key.split('_').map(Number);
  return cell.lines.map(l => ({ style: LINE_STYLES[l[0]] ?? 'solid', line: Array.from({ length: (l.length - 1) / 2 }, (_, i) => [ci * 1000 + l[1 + i * 2] / 10, cj * 1000 + l[2 + i * 2] / 10] as const) }));
}
