import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {balcony, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {boxBand, buildHandBlock, longBand, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import {wallsOf} from './worship-walls';
import source from './sint-jacob-plantage-footprints.json';

/**
 * DE NIEUWE SINT JACOB, Plantage Middenlaan 50-54 (BAG pand 0363100012186093, 2022; 325 flats with the R.K. zorgcentrum
 * Sint Jacob on the site of the old Sint Jacob home; architect Pi de Bruijn, de Architekten Cie., per buurtorganisatie1018.nl
 * "Sint Jacob nieuwbouw"; lane blocks-centre-20261206, dominant backlog rank 3). Massing: the 3DBAG LoD2.2 shell
 * (sint-jacob-plantage-footprints.json, bag-shell-prepare.ts) with its zinc mansard; every rectangular wall rebuilt by
 * hand-block-kit.ts. The whole block speaks one language, read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0)
 * listed in sint-jacob-plantage-inventory.json (2025 summer crops of the Middenlaan, Muidergracht and Lepellaan fronts,
 * 2023 overcast crops of the Plantage Kerklaan side for the colours):
 *  - a two-storey base of grey-brown brick piers (0.85 m) on a 7.05 m unit: one wide two-storey loggia bay (2.6 m, dark
 *    framed glazing, a dark rail across it at the mezzanine floor) and two narrow two-storey window slots (0.9 and 1.0 m);
 *  - a white concrete band at 6.65-7.55 m, which steps out under the wide bays as the first-floor balcony slab;
 *  - four upper storeys (floors 7.6, 10.55, 13.5, 16.45 m) of paler brick: tall narrow windows with a dark panel under the
 *    glass over the narrow slots, and over the wide bay a glazed balcony door with a cantilevered dark balcony on bars (bars every 0.55 m, for the budget)
 *    (white stepped slabs instead on the Muidergracht middle front, w01-210);
 *  - the zinc mansard of the shell over a coping at the 3DBAG wall top.
 * The court walls and the recessed gateway walls on the Middenlaan take the inferred grid.
 * Colours: the 2023 overcast crops relative to the white band (piers 0.56/0.53/0.52 of it, upper brick 0.84/0.80/0.86).
 * Not modelled: the corner loggia towers (white slabs on three sides) are drawn as the regular unit; dormers and roof
 * terraces in the mansard; the glass rails of the corner loggias.
 */
/**
 * The shell, repaired where the 3DBAG LoD2.2 is wrong on the SW front between -71 and -37 m east: the street walls there stop
 * at 21.6, 11.6 and 0 m under the 22.4 m roof (the 2025 panorama recording_2025-06-19_04-38-42_01644, w08-210, shows the
 * full six storeys), joined to the roof by a sliver sloping to the street and by inner walls with sloping tops. The sliver
 * (surface 205) and the inner walls (125, 126, 173) are dropped, the street walls (4, 5, 6, 16) are redrawn as rectangles
 * from the ground to 22.4 m, and a flat strip at 22.4 m closes the roof between them and roof 197.
 */
const SHELL_TOP = 22.4, DROP = new Set([205, 125, 126, 173]), RAISE = new Set([4, 5, 6, 16]);
const ROOF_STRIP: P2[] = [[-70.1, 17.4], [-65.2, 20.2], [-37.2, 36.1], [-37.4, 37.0], [-37.5, 37.2], [-38.2, 36.9], [-47.3, 31.7], [-59.9, 24.5], [-70.7, 18.3]];
function repairedShell(): Src {
  const raw = source as unknown as Src;
  const surfaces = raw.surfaces.flatMap((sf, i) => {
    if (DROP.has(i)) return [];
    if (!RAISE.has(i)) return [sf];
    // the wall's two plan ends, in ring order, as a vertical rectangle 0 .. SHELL_TOP
    const r = sf.rings[0], ends: number[][] = [];
    for (const q of r) if (!ends.some(e => Math.hypot(e[0] - q[0], e[2] - q[2]) < 0.05)) ends.push(q);
    const [u, v] = [ends[0], ends[ends.length - 1]];
    return [{...sf, rings: [[[u[0], SHELL_TOP, u[2]], [u[0], 0, u[2]], [v[0], 0, v[2]], [v[0], SHELL_TOP, v[2]]]]}];
  });
  surfaces.push({...raw.surfaces[205], rings: [ROOF_STRIP.map(([x, z]) => [x, SHELL_TOP, z])]});
  return {...raw, surfaces};
}
const src = repairedShell();

/** The SW (Roetersstraat side, f1) and NW (f4) fronts are dark brick throughout (2025 pano w08-210, 2022 panos w04-300/w17-300);
 * the Middenlaan (f3) and SE (f2) fronts pale cream over buff-grey piers. */
const DARK_BRICK: Col = 'red', DARK_FRONTS = new Set([0, 3]);
const ZINC: Col = 'slate', PIER: Col = 'greyBrick', UPPER: Col = 'brick', WHITE: Col = 'stone', DARK: Col = 'dark', RAIL: Col = 'bronze', SLAB: Col = 'concrete';
/** The base unit: wide loggia bay, pier, narrow slot, pier, narrow slot, pier (metres). */
const U = {wide: 2.6, pier: 0.85, n1: 0.9, n2: 1.0} as const;
const UNIT = U.wide + U.pier + U.n1 + U.pier + U.n2 + U.pier;
const BASE_TOP = 6.65, BAND_TOP = 7.55, FLOORS = [7.6, 10.55, 13.5, 16.45];
/** The 3DBAG walls rise to 22.4 m: the zinc mansard is drawn as their top band, over the coping at 19.45 m. */
const MANSARD = 19.45;
/** The court gateway on the Middenlaan front (f3), metres from its viewer's-left end. */
const GATEWAY: [number, number] = [50.1, 58.0];

type WallRow = [string, number, P2, P2, P2];
/** Exposed walls (hand-block-walls.ts sint-jacob-plantage): tag, length, a (viewer's left), b, outward normal; native metres.
 * Used to place the white-balcony stretches on the merged fronts. */
const WALLS: WallRow[] = [["w01-210", 36.82, [-40.71, 35.36], [-8.69, 53.55], [-0.494, 0.8695]], ["w02-30", 27.05, [60.14, -12.39], [36.66, -25.83], [0.4967, -0.8679]], ["w03-30", 27.04, [4.6, -44.09], [-18.9, -57.48], [0.4949, -0.869]], ["w04-300", 23.96, [-41.16, -37.39], [-53.05, -16.6], [-0.8681, -0.4964]], ["w05-300", 23.95, [-54.7, -13.69], [-66.59, 7.09], [-0.868, -0.4966]], ["w06-120", 23.93, [27.8, 60.85], [39.65, 40.06], [0.8687, 0.4953]], ["w07-120", 23.89, [41.32, 37.13], [53.15, 16.37], [0.8687, 0.4953]], ["w08-210", 20.86, [-57.75, 23.12], [-39.63, 33.45], [-0.4952, 0.8688]], ["w09-210", 19.71, [-7.59, 51.66], [9.55, 61.39], [-0.4934, 0.8698]], ["w10-300", 17.09, [-26.29, -59.34], [-34.74, -44.48], [-0.8691, -0.4946]], ["w11-120", 17.08, [57.04, 7.8], [65.5, -7.03], [0.8686, 0.4955]], ["w12-120", 9.38, [49.18, 14.11], [53.83, 5.96], [0.8685, 0.4957]], ["w13-300", 9.35, [-32.55, -43.25], [-37.19, -35.13], [-0.8682, -0.4962]], ["w14-30", 7.33, [-19.91, -55.73], [-26.29, -59.34], [0.4929, -0.8701]], ["w15-30", 7.32, [65.5, -7.03], [59.15, -10.67], [0.4967, -0.8679]], ["w16-210", 6.88, [9.87, 60.83], [15.85, 64.23], [-0.4943, 0.8693]], ["w17-300", 5.49, [-68.25, 10.01], [-70.98, 14.77], [-0.8679, -0.4968]], ["w18-120", 5.48, [23.39, 68.53], [26.13, 63.79], [0.8664, 0.4994]], ["w19-29", 5.17, [35.55, -23.88], [31.03, -26.39], [0.4856, -0.8742]], ["w20-30", 5.17, [7.95, -39.52], [3.49, -42.13], [0.5053, -0.8629]], ["w21-345", 4.71, [26.68, -28.8], [22.13, -27.56], [-0.263, -0.9648]], ["w22-75", 4.69, [13.52, -32.46], [12.28, -36.99], [0.9642, -0.2651]], ["w23-30", 4.57, [53.15, 16.37], [49.18, 14.11], [0.4951, -0.8688]], ["w24-30", 4.57, [-37.19, -35.13], [-41.16, -37.39], [0.4951, -0.8688]]];
/** Fronts whose upper balconies are white stepped slabs, not dark slabs on bars. */
const WHITE_BALCONIES = new Set(['w01-210', 'w04-300']);

const NARROW_UP: OpenOpts = {depth: 0.22, frame: DARK, edge: 0, bars: [0.6]};
const NARROW_BASE: OpenOpts = {depth: 0.35, frame: DARK, edge: 0.06, rows: 3};

/** Unit start positions along a wall of length `len` (centred, a pier at each end), or [] when no unit fits. */
export function unitStarts(len: number): number[] {
  const n = Math.floor((len - U.pier) / UNIT);
  if (n < 1) return [];
  const m = (len - (U.pier + n * UNIT)) / 2 + U.pier;
  return Array.from({length: n}, (_, k) => m + k * UNIT);
}

/**
 * The four street fronts: the edges of the merged BAG ring (facadeRing), each one straight line along which the 3DBAG
 * shell walls run in pieces of up to 91 m (the brief's walls are cut where the neighbourhood changes, not where the
 * facade does). a is the viewer's left; units are laid along the whole front.
 */
/** Length of [p, q] covered by the union of spans. */
function covered(spans: [number, number][], p: number, q: number): number {
  const cut = spans.map(([x, y]) => [Math.max(x, p), Math.min(y, q)] as [number, number]).filter(([x, y]) => y > x).sort((u, v) => u[0] - v[0]);
  let sum = 0, end = p;
  for (const [x, y] of cut) { if (y > end) { sum += y - Math.max(x, end); end = y; } }
  return sum;
}

function streetFronts(): Front[] {
  const ring = (source as unknown as {facadeRing: P2[]}).facadeRing;
  return ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), t: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const n: P2 = [-t[1], t[0]];
    // stretches of this front that the brief walls in WHITE_BALCONIES cover (same facing, on the line)
    const white = WALLS.filter(w => WHITE_BALCONIES.has(w[0]) && w[4][0] * n[0] + w[4][1] * n[1] > 0.97)
      .map(w => [w[2], w[3]].map(p => (p[0] - a[0]) * t[0] + (p[1] - a[1]) * t[1]).sort((x, y) => x - y) as [number, number]);
    // stretches where the shell stands back from the line (the Middenlaan gateway, corner loggias): no unit there, the
    // walls keep the court grid; a white slab or window drawn on the line would stand clear of them or hide their windows
    const span = (w: {origin: number[]; tangent: number[]; length: number}) => { const s0 = (w.origin[0] - a[0]) * t[0] + (w.origin[1] - a[1]) * t[1]; return [s0, s0 + w.length * (w.tangent[0] * t[0] + w.tangent[1] * t[1])].sort((x, y) => x - y) as [number, number]; };
    const onLine = wallsOf(src as never).filter(w => w.base < 1 && w.n[0] * n[0] + w.n[1] * n[1] > 0.97 && Math.abs((w.origin[0] - a[0]) * n[0] + (w.origin[1] - a[1]) * n[1]) <= 0.3).map(span);
    const blocked = wallsOf(src as never).filter(w => w.base < 1 && w.length > 0.5 && Math.abs(w.n[0] * n[0] + w.n[1] * n[1]) > 0.97)
      .filter(w => { const d = (w.origin[0] - a[0]) * n[0] + (w.origin[1] - a[1]) * n[1]; return Math.abs(d) > 0.3 && Math.abs(d) < 8; })
      .map(w => { const s0 = (w.origin[0] - a[0]) * t[0] + (w.origin[1] - a[1]) * t[1]; return [s0, s0 + w.length * (w.tangent[0] * t[0] + w.tangent[1] * t[1])].sort((x, y) => x - y) as [number, number]; })
      .filter(([p, q]) => q > 0 && p < len)
      // a wall behind the line is a gap only where no shell wall stands on the line in front of it (the SW front has an
      // inner face 1.2 m behind its street walls; the NW recess at 69-90 m has none)
      .filter(([p, q]) => covered(onLine, p, q) < 0.8 * (q - p));
    // the court gateway on the Middenlaan (BAG ring notch, vertices 21-26; photo w21-345/w22-75): a two-storey passage
    // drawn inside shell wall 11 (s 45.7-58.3), and no unit over the notch
    const gate = i === 2 ? GATEWAY : null;
    return front(`f${i + 1}`, len, a, b, n, white, blocked, gate, DARK_FRONTS.has(i));
  });
}

function front(tag: string, len: number, a: P2, b: P2, n: P2, whiteSpans: [number, number][], blocked: [number, number][], gate: [number, number] | null, dark = false): Front {
  const pier = dark ? DARK_BRICK : PIER, upper = dark ? DARK_BRICK : UPPER;
  const starts = unitStarts(len).filter(s0 => !blocked.some(([p, q]) => p < s0 + UNIT - 0.1 && q > s0 + 0.1)), wins: Win[] = [];
  if (gate) wins.push({s: (gate[0] + gate[1]) / 2, w: gate[1] - gate[0], y: [0.15, 6.4], o: {depth: 4.0, back: DARK, frame: DARK, edge: 0.08}});
  /** Units whose base stands in the gateway (or straddles the short shell wall beside it) keep their upper storeys only. */
  const baseFree = (s0: number) => !gate || !(gate[0] - 0.4 < s0 + UNIT - 0.1 && gate[1] + 1.5 > s0 + 0.1);
  for (const s0 of starts) {
    const cw = s0 + U.wide / 2, c1 = s0 + U.wide + U.pier + U.n1 / 2, c2 = s0 + U.wide + U.pier + U.n1 + U.pier + U.n2 / 2;
    if (baseFree(s0)) wins.push({s: cw, w: U.wide, y: [0.15, 6.45], o: {depth: 0.7, frame: DARK, edge: 0.07, bars: [2.6]}});
    if (baseFree(s0)) wins.push({s: c1, w: U.n1, y: [0.15, 6.45], o: NARROW_BASE}, {s: c2, w: U.n2, y: [0.15, 6.45], o: NARROW_BASE});
    for (const f of FLOORS) {
      wins.push({s: cw, w: 2.2, y: [f + 0.05, f + 2.5], o: {depth: 0.25, frame: DARK, edge: 0, cols: 2}});
      wins.push({s: c1, w: U.n1, y: [f + 0.1, f + 2.5], o: NARROW_UP}, {s: c2, w: U.n2, y: [f + 0.1, f + 2.5], o: NARROW_UP});
    }
  }
  const isWhite = (s: number) => whiteSpans.some(([p, q]) => s > p && s < q);
  return {
    tag, a, b, n,
    segs: [{s: [0, len], bands: [[BASE_TOP, pier], [BAND_TOP, WHITE], [MANSARD, upper], [99, ZINC]], wins}],
    extra: (bt: BuildingTools, F: FR) => {
      // the white band, 15 cm proud
      longBand(bt, F, 0, F.len, BASE_TOP, BAND_TOP, 0.15, WHITE);
      for (const s0 of starts) {
        const cw = s0 + U.wide / 2;
        // the mezzanine rail across the loggia bay, inside its recess
        if (baseFree(s0)) slab(bt, F.f, cw, 3.75, U.wide - 0.1, 0.95, 0.04, RAIL, -0.4);
        // first-floor balcony: the white band stepping out under the wide bay (two tiers)
        boxBand(bt, F, cw - 1.6, cw + 1.6, BASE_TOP - 0.1, BAND_TOP, 1.45, WHITE);
        boxBand(bt, F, cw - 1.45, cw + 1.45, BASE_TOP - 0.35, BASE_TOP - 0.1, 1.25, WHITE);
        for (const f of FLOORS.slice(1)) {
          if (isWhite(cw)) {
            boxBand(bt, F, cw - 1.55, cw + 1.55, f - 0.35, f, 1.35, WHITE);
            boxBand(bt, F, cw - 1.4, cw + 1.4, f - 0.55, f - 0.35, 1.2, WHITE);
          } else balcony(bt, F, cw - 1.4, 2.8, 1.5, f, {slab: SLAB, rail: RAIL, slabT: 0.25, railH: 1.05, sides: true, barSpacing: 0.55});
        }
      }
    },
  };
}

/** Court and gateway walls: the street bands, one window per 3.5 m on each storey that fits under the wall top. */
const court = (yt: number): Zone => ({
  bands: [[BASE_TOP, PIER], [BAND_TOP, WHITE], [MANSARD, UPPER], [99, ZINC]],
  rows: [{y: [0.3, 6.2], pitch: 3.5, w: 1.2}, ...FLOORS.filter(f => f + 2.45 < yt - 0.6).map(f => ({y: [f + 0.15, f + 2.45] as [number, number], pitch: 3.5, w: 1.0}))],
});

export function buildSintJacobPlantage(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: streetFronts(), wall: UPPER, roof: 'slate', ledge: WHITE, setbackAbove: 17.5, setbackColour: UPPER,
    gridDefaults: {depth: 0.2, edge: 0, frame: DARK},
    // court and gateway walls: the same bands, one window per 3.5 m on each storey (no photograph reaches the court)
    zoned: w => (w.yt - w.yb > 2.5 && w.len > 2.5 ? court(w.yt) : null),
  });
}
