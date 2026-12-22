/**
 * The canopy block of Kinkerstraat 168-184 (one 1989 design over six panden and two models, kinkerstraat-182-184 and
 * kinkerstraat-142-178): a deep concrete canopy with a glass-block terrace parapet on it, shops under it, four storeys of tall
 * windows, balcony stacks. David 2026-12-21: "failing to capture the vibe of the overhangs and the glass blocks especially due to
 * where the signs should sit". Heights and projections off the June 2025 panoramas (five positions; the canopy's edge and
 * the wall from their crossing sight lines): on the Kinkerstraat it stands 0.6 m out from the street line and the shopfronts
 * 1.5 m behind it, so the pavement is covered 2.1 m deep. The boards of the shops hang on the canopy's fascia.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type Col, type FR, type OpenOpts} from './modern-front-kit';
import type {Win} from './hand-block-kit';

export const CANOPY = {outM: 0.6, soffitM: 3.3, fasciaM: 3.88, slabM: 4.12, parapetM: 5.08, setbackM: 1.5} as const;
export type CanopyColours = {conc: Col; blocks: Col; rail: Col};
/** Where the shops' boards go: on the fascia. */
export const FASCIA_Y: [number, number] = [CANOPY.soffitM + 0.04, CANOPY.fasciaM - 0.04];

/**
 * The canopy and its parapet from s0 to s1, `outM` out from the front. `parapet`: the parapet's own ends when they differ (round a
 * corner the slab of one front fills the corner square, both parapets run to it).
 */
export function drawCanopy(b: BuildingTools, F: FR, [s0, s1]: [number, number], c: CanopyColours, outM: number = CANOPY.outM, parapet: [number, number] = [s0, s1]) {
  const {soffitM, fasciaM, slabM, parapetM} = CANOPY, mid = (s0 + s1) / 2, len = s1 - s0;
  slab(b, F.f, mid, soffitM, len, slabM - soffitM, outM - 0.06, c.conc, 0);
  slab(b, F.f, mid, soffitM, len, fasciaM - soffitM, 0.06, c.conc, outM - 0.06);
  slab(b, F.f, mid, slabM - 0.14, len, 0.14, 0.16, c.conc, outM - 0.06);
  // panels of glass blocks (0.24 m) between concrete posts, a kerb, a cap and a dark rail over it
  const [p0, p1] = parapet, pm = (p0 + p1) / 2, pl = p1 - p0, y0 = slabM, y1 = parapetM, blockM = 0.24;
  const panels = Math.max(1, Math.round(pl / 3.35)), step = pl / panels, n = Math.round(step / blockM);
  slab(b, F.f, pm, y0, pl, y1 - y0, 0.08, c.blocks, outM - 0.1);
  slab(b, F.f, pm, y0, pl, 0.08, 0.14, c.conc, outM - 0.12);
  slab(b, F.f, pm, y1 - 0.07, pl, 0.07, 0.14, c.conc, outM - 0.12);
  slab(b, F.f, pm, y1 + 0.09, pl, 0.04, 0.04, c.rail, outM - 0.08);
  for (let k = 0; k <= panels; k++) slab(b, F.f, Math.min(p1 - 0.05, Math.max(p0 + 0.05, p0 + k * step)), y0, 0.1, y1 - y0, 0.14, c.conc, outM - 0.12);
  for (let y = y0 + 0.08 + blockM; y < y1 - 0.12; y += blockM) slab(b, F.f, pm, y - 0.018, pl, 0.036, 0.02, c.conc, outM - 0.025);
  for (let k = 0; k < panels; k++) for (let j = 1; j < n; j++) slab(b, F.f, p0 + (k + j / n) * step, y0, 0.036, y1 - y0, 0.02, c.conc, outM - 0.025);
}

/** The three tall storeys (the lowest starts on the terrace) and the low top one. */
export const TALL_ROWS: [number, number][] = [[4.16, 6.55], [6.8, 9.35], [9.6, 12.15]];
export const TOP_ROW: [number, number] = [12.95, 14.55];
export type CanopyUpper = {
  /** Tall windows: centre, or centre and width (more than 1.6 m: split in lights). */
  tall: (number | [number, number])[];
  /** Balcony stacks: from, to along the front (window and door behind them on every tall storey, balconies on the 2nd and 3rd floor). */
  stacks: [number, number][];
  /** Windows of the top storey (absent: over every tall window). */
  top?: number[];
};

/** The openings of the storeys over the canopy. */
export function upperWins(u: CanopyUpper, frame: Col): Win[] {
  const tall = (w: number, y0: number): OpenOpts => ({depth: 0.18, edge: 0.07, bar: 0.06, frame, cols: Math.max(1, Math.round(w / 1.12)),
    bars: y0 < 5 ? [1.85] : [0.72, 1.85]}); // the parapet hides the lowest storey's spandrel
  const behind: OpenOpts = {depth: 0.9, edge: 0.07, bar: 0.07, frame, cols: 3, bars: [1.95]}, wins: Win[] = [];
  for (const y of TALL_ROWS) {
    for (const t of u.tall) { const [s, w] = typeof t === 'number' ? [t, 1.12] : t; wins.push({s, w, y, o: tall(w, y[0]), across: true}); }
    for (const [s0, s1] of u.stacks) wins.push({s: (s0 + s1) / 2, w: s1 - s0 - 0.2, y: [y[0], y[1] - 0.05], o: behind, across: true});
  }
  for (const s of u.top ?? u.tall.map(t => (typeof t === 'number' ? t : t[0]))) wins.push({s, w: 1.12, y: TOP_ROW, o: {depth: 0.18, edge: 0.07, bar: 0.05, frame, cols: 2}, across: true});
  return wins;
}

/** The balconies, and the white sill lines over the brick from s0 to s1. */
export function drawUpper(b: BuildingTools, F: FR, [s0, s1]: [number, number], u: CanopyUpper, c: {white: Col; rail: Col}) {
  for (const [, y] of TALL_ROWS) slab(b, F.f, (s0 + s1) / 2, y + 0.1, s1 - s0, 0.06, 0.03, c.white, 0);
  for (const [a, z] of u.stacks) for (const y of [TALL_ROWS[1][0] - 0.05, TALL_ROWS[2][0] - 0.05]) balcony(b, F, a, z - a, 1.15, y, {r: 0.05, slabT: 0.24, railH: 0.95, rail: c.rail});
}
