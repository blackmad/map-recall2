import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {archBand, archSlab, getSink, letters, patternPanel, poly, put, ringFrame, segBand, setSink, slab, type Frame} from './nearbar-kit';
import {speklagen, type BandOpening} from '../../src/canalRecall/landmarks/speklagen';
import {scrollConsoleOutline} from '../../src/canalRecall/landmarks/scrollConsole';
import source from './eden-hotel-footprints.json';

/**
 * EDEN HOTEL, Amstel 142-144 / Amstelstraat 17 (BAG pand 0363100012186290, BAG year 1899): one pand that holds the hotel's
 * Amstel front, the 1899 house beside its entrance, the striped neo-renaissance corner building to the east, the modern
 * infill slot between them, the Amstelstraat wing with the hotel's back entrance, and the canal houses round the block.
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json, bag-shell-prepare.ts); the parapets, the attic cornice, the gables and
 * the tower that stand above the 3DBAG roof line are drawn on the front planes.
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0), 50 px/m, y up from the crop's foot:
 *  - Amstel front, facade ring edge 36 (13.1 m, t from the east end): TMX7316010203-000711_pano_0000_003817 (2018,
 *    w05-6.jpg, h = (1038 - y) / 50) and TMX7316010203-002310_pano_0001_000655 (2021, w05-6.alt.jpg and the whole north
 *    front chord). The hotel (t 0-6.6): six storeys of red brick with cream courses, two rows of buff tile panels with
 *    dark diamonds, two wide buff bands, a grey stone first storey, the entrance under the dark canopy lettered
 *    EDEN HOTEL AMSTERDAM (2021 and 2022: TMX7316010203-002865_pano_0002_000208), a brick parapet between corner piers.
 *    The house beside it (t 6.6-13.1): brown brick, three axes, white keystones and courses, a stone plinth with the stoop
 *    and the door in the east axis, a white attic with three small lights carried on four scroll consoles, a crest.
 *  - The striped corner building, ring edges 26-30, measured on the chord (29.04,-28.59)-(14.29,-33.38), 15.5 m:
 *    TMX7316010203-002310_pano_0001_000655 (2021); red brick with cream courses (speklagen), a dark stone ground storey
 *    with arched recesses, an oriel, arched windows, a pointed gable with a pinnacle and a square tower with a copper cap.
 *  - The slot (edge 34): dark brick, a column of small windows and a glazed strip with red spandrel panels (2021 chord).
 *  - Amstelstraat, edges 5-6 (30 m, t from the west end): TMX7316010203-002865_pano_0002_000154 (2022, w01-185.jpg,
 *    h = (1038 - y) / 50 x 1.04 to the 3DBAG 19.2 m wall): the dark brick hotel wing with two pointed gables and shop
 *    bays, and the back entrance with a glazed bay, the lettered fascia EDEN HOTEL AMSTERDAM and a slotted parapet.
 *  - The other walls (canal houses round the block): brick fronts with white-framed windows on their storeys, white
 *    plaster ground storeys and white cornices, from the brief's aimed views (scripts/landmarks/eden-hotel-brief.md).
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const R = src.facadeRing;
const E = (i: number) => ringFrame(R, i);

/** Vertical scale of each crop to the model (see the review sheet; 1 = as rectified). */
const SE = 1, SS = 0.93, SA = 1;
const hE = (y: number) => +(((1038 - y) / 50) * SE).toFixed(2);
const hS = (y: number) => +(((1200 - y) / 50) * SS).toFixed(2);
const hA = (y: number) => +(((1038 - y) / 50) * SA).toFixed(2);
const px = (x: number) => +(x / 50).toFixed(2);

export function buildEdenHotel(_w: number, _d: number, b: BuildingTools) {
  const c = (s: Surface) => {
    const r = s.rings[0];
    return [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[2], 0) / r.length];
  };
  addShell(b, src as never, {
    wall: 'greyBrick', roof: 'slate',
    wallFor: s => {
      const [x, z] = c(s);
      if (z < -26.5) return x > 14.3 ? 'red' : x > 10.25 ? 'pink' : x > 3.7 ? 'brick' : 'greyBrick';
      if (z > 30) return 'pink';
      return 'greyBrick';
    },
    roofFor: s => {
      const ys = s.rings[0].map(p => p[1]);
      return Math.max(...ys) - Math.min(...ys) > 1.2 ? 'slate' : 'slate';
    },
  });
  const sink0 = getSink();
  setSink(0.04, true);
  eden(b);
  house142(b);
  striped(b);
  slot(b);
  amstelstraat(b);
  canalWalls(b);
  setSink(sink0);
}

// ---------------------------------------------------------------------------------------------------------------- parts

interface SashOpts {frame?: string; sash?: string; sill?: string | false; transom?: number | false; out?: number; panes?: number}
/** A two-light window: white outer frame, glass, red-brown sash bars (mullion, transom), an optional stone sill. */
function sashWin(b: BuildingTools, F: Frame, t: number, w: number, y0: number, y1: number, o: SashOpts = {}) {
  const out = o.out ?? 0, h = y1 - y0, sash = o.sash ?? 'bronze';
  slab(b, F, t, y0 - 0.05, w + 0.1, h + 0.1, 0.07, o.frame ?? 'frame', out);
  slab(b, F, t, y0, w, h, 0.11, 'glass', out);
  const panes = o.panes ?? 2;
  for (let k = 1; k < panes; k++) slab(b, F, t - w / 2 + (w * k) / panes, y0, 0.07, h, 0.15, sash, out);
  if (o.transom !== false) slab(b, F, t, y0 + h * (o.transom ?? 0.72), w, 0.07, 0.15, sash, out);
  if (o.sill !== false) slab(b, F, t, y0 - 0.15, w + 0.2, 0.1, 0.17, o.sill ?? 'stone', out);
}

/** Round-headed two-light window of the striped building: a cream surround, near-black frame and bars. */
function archSash(b: BuildingTools, F: Frame, t: number, w: number, y0: number, y1: number, surround = 'stone', out = 0) {
  archSlab(b, F, t, y0 - 0.12, w + 0.36, y1 - y0 + 0.3, 0.045, surround, out, 6);
  out += 0.025;
  archSlab(b, F, t, y0 - 0.04, w + 0.08, y1 - y0 + 0.08, 0.07, 'dark', out, 6);
  archSlab(b, F, t, y0, w, y1 - y0, 0.11, 'glass', out, 6);
  slab(b, F, t, y0, 0.07, y1 - y0 - w / 2, 0.15, 'dark', out);
  slab(b, F, t, y1 - w / 2 - 0.04, w, 0.07, 0.15, 'dark', out);
  slab(b, F, t, y0 - 0.15, w + 0.3, 0.12, 0.18, surround, out);
}

/** A scroll console (scrollConsole.ts) of width w at t, foot at y0, extruded across the bracket. */
function scrollConsole(b: BuildingTools, F: Frame, t: number, y0: number, w: number, h: number, top: number, foot: number, r: number, col: string) {
  const sh = new T.Shape(scrollConsoleOutline({h, top, foot, r, steps: 4}).map(([o, y]) => new T.Vector2(o, y)));
  const g = new T.ExtrudeGeometry(sh, {depth: w, bevelEnabled: false});
  g.rotateY(-Math.PI / 2);
  g.translate(w / 2, 0, -0.04);
  put(b, F, g, t, y0, 0, col);
}

/** Bands (speklagen) across [t0, t1] that stop at the openings, drawn `d` proud. */
function bands(b: BuildingTools, F: Frame, t0: number, t1: number, rows: {y: number; h: number}[], openings: BandOpening[], col: string, d = 0.03) {
  for (const r of speklagen({t0, t1, bands: rows, openings, gap: 0.02})) slab(b, F, (r.t0 + r.t1) / 2, r.y, r.t1 - r.t0, r.h, d, col);
}

// ----------------------------------------------------------------------------------------------------- the hotel front

const DIAMONDS = ['00100001000010000100', '01010010100101001010', '10001100011000110001', '01010010100101001010', '00100001000010000100'];

/** How far the hotel front's full-width pieces run into the striped building's return at t 0 (their ends hidden in it). */
const L0 = 0.06;

function eden(b: BuildingTools) {
  const F = E(36).f, W = 6.6;
  const cols = [1.46, 3.44, 5.44], ww = 1.3;
  const rows: [number, number][] = [[hE(275), hE(205)], [hE(410), hE(342)], [hE(545), hE(475)], [hE(675), hE(605)]];
  const openings: BandOpening[] = [];
  for (const t of cols) for (const [y0, y1] of rows) openings.push({t0: t - ww / 2 - 0.06, t1: t + ww / 2 + 0.06, y0: y0 - 0.2, y1: y1 + 0.06});
  // parapet above the 3DBAG roof line (17.4 m), corner piers with stone caps, a corbelled brick frieze and the cornice band
  const top = 17.4, para = hE(118);
  // its own sink (0.35 m, past the staggered range): above the 3DBAG roof the back of the parapet is seen, and the staggered back planes of the
  // frieze and cornice slabs would otherwise meet it
  if (para > top) { const sk = getSink(); setSink(0.35); slab(b, F, (W - L0) / 2, top - 0.3, W + L0, para - top + 0.3, 0.4, 'brick'); setSink(sk, true); }
  for (const t of [0.19, W - 0.22]) { slab(b, F, t, top - 1.2, 0.5, para - top + 1.45, 0.47, 'brick'); slab(b, F, t, para + 0.15, 0.6, 0.14, 0.55, 'stone'); }
  slab(b, F, W / 2, para - 0.12, W - 0.9, 0.17, 0.47, 'stone');
  slab(b, F, (W - L0 - 0.03) / 2, hE(190), W + L0 + 0.03, 0.22, 0.2, 'stone');
  slab(b, F, W / 2, hE(175), W - 0.9, 0.3, 0.12, 'pink');
  // windows, rows 3-6
  for (const t of cols) for (const [y0, y1] of rows) sashWin(b, F, t, ww, y0, y1);
  // cream courses at the sill and head lines, stopping at the windows, and pier blocks between
  const courseY = rows.flatMap(([y0, y1]) => [{y: y0 - 0.3, h: 0.14}, {y: y1 + 0.12, h: 0.14}]);
  bands(b, F, -L0, W, courseY, openings, 'stone');
  for (const [y0, y1] of rows) for (const t of [0.45, 2.45, 4.44, W - 0.45]) slab(b, F, t, (y0 + y1) / 2 - 0.12, 0.42, 0.24, 0.05, 'stone');
  // tile panels with dark diamonds under rows 6 and 5; the two wide buff bands
  for (const yb of [hE(315), hE(450)]) for (const t of cols) patternPanel(b, F, t, yb, ww, 0.6, DIAMONDS, 'ochre', 'bronze', 0.04, 0.04);
  for (const [ya, yb] of [[hE(583), hE(553)], [hE(713), hE(683)]]) slab(b, F, (W - L0) / 2, ya, W + L0, yb - ya - 0.05, 0.08, 'ochre');
  // grey stone first storey: facing, pilasters at the piers, the cornice over it, row 2 windows
  const s0 = hE(855), s1 = hE(718);
  slab(b, F, (W - L0) / 2, s0, W + L0, s1 - s0, 0.05, 'sandstone');
  for (const [t, w] of [[0.15, 0.42], [2.45, 0.36], [4.45, 0.36], [W - 0.2, 0.36]]) slab(b, F, t, s0, w, s1 - s0, 0.12, 'sandstone');
  slab(b, F, W / 2, s1 - 0.05, W + 0.1, 0.18, 0.25, 'sandstone');
  for (const t of cols) sashWin(b, F, t, ww, hE(835), hE(750), {out: 0.05, sill: 'sandstone'});
  // ground storey: stone piers at both ends, the dark open entrance with the lobby glass at its back, the canopy
  for (const t of [0.17, W - 0.35]) slab(b, F, t, 0, t < 1 ? 0.46 : 0.7, s0, 0.12, 'sandstone');
  slab(b, F, 3.1, 0, 5.0, s0 - 0.05, 0.03, 'glass');
  slab(b, F, 3.1, 0.1, 3.0, 2.3, 0.06, 'glass', 0.03);
  for (const t of [1.6, 2.6, 3.6, 4.6]) slab(b, F, t, 0.1, 0.1, 2.3, 0.14, 'green', 0.03);
  canopy(b, F, 0.1, W - 0.4, hE(890) - 0.05, hE(855), 2.2);
}

/** The flat entrance canopy: a dark box with white letters EDEN HOTEL AMSTERDAM and a gold logo square at each end. */
function canopy(b: BuildingTools, F: Frame, t0: number, t1: number, y0: number, y1: number, deep: number) {
  const tc = (t0 + t1) / 2, w = t1 - t0, h = y1 - y0;
  slab(b, F, tc, y0, w, h, deep, 'green');
  slab(b, F, tc, y0 - 0.02, w - 0.1, 0.03, deep - 0.05, 'sandstone');
  for (const t of [t0 + 0.32, t1 - 0.32]) {
    slab(b, F, t, y0 + 0.09, 0.42, h - 0.18, 0.05, 'gold', deep);
    letters(b, F, 'E', t, y0 + 0.13, deep + 0.05, 0.045, 0.045, 'green', 0.045);
  }
  const pxL = Math.min(0.04, (w - 1.2) / 119);
  letters(b, F, 'EDEN HOTEL AMSTERDAM', tc, y0 + (h - 7 * pxL) / 2, deep, pxL, 0.045, 'concrete');
}

// ---------------------------------------------------------------------------------------- the house beside the entrance

function house142(b: BuildingTools) {
  const F = E(36).f, t0 = 6.6, t1 = 13.1, W = t1 - t0, tc = (t0 + t1) / 2;
  const cols = [7.87, 9.85, 11.95], ww = 1.28;
  const rows: [number, number][] = [[hE(700), hE(590)], [hE(545), hE(465)], [hE(415), hE(345)]];
  // stone plinth with two basement lights; ground storey: door axis with transom, two tall windows
  slab(b, F, tc, 0, W, hE(918), 0.08, 'blue');
  for (const t of [9.8, 12.0]) sashWin(b, F, t, 1.1, hE(1000), hE(955), {sill: false, transom: false, out: 0.08, panes: 2});
  for (const t of cols.slice(1)) sashWin(b, F, t, ww, hE(910), hE(765));
  const d0 = hE(1000), d1 = hE(840);
  slab(b, F, cols[0], d0, 1.4, hE(760) - d0 + 0.1, 0.12, 'concrete');
  slab(b, F, cols[0], d0, 1.1, d1 - d0, 0.16, 'bronze');
  slab(b, F, cols[0], d0 + 0.2, 0.05, d1 - d0 - 0.4, 0.2, 'bronze');
  sashWin(b, F, cols[0], 1.1, d1 + 0.1, hE(765), {sill: false, transom: false, out: 0.1, panes: 2});
  // stoop: steps out to the street, an iron rail each side
  for (let k = 0; k < 4; k++) slab(b, F, cols[0], k * 0.19, 1.3, 0.19, 1.25 - k * 0.28, 'blue');
  for (const s of [-1, 1]) slab(b, F, cols[0] + s * 0.62, 0.75, 0.04, 0.9, 1.1, 'green');
  // upper rows
  const openings: BandOpening[] = [];
  for (const [y0, y1] of [[hE(910), hE(765)], ...rows]) for (const t of cols) openings.push({t0: t - ww / 2 - 0.05, t1: t + ww / 2 + 0.05, y0: y0 - 0.2, y1: y1 + 0.05});
  for (const t of cols) for (const [y0, y1] of rows) sashWin(b, F, t, ww, y0, y1, {sill: 'concrete'});
  // white courses at the springing line of each row, keystones over the heads, brick relieving arches
  const springs = [hE(790), ...rows.map(([, y1]) => y1 - 0.25)];
  bands(b, F, t0, t1, springs.map(y => ({y, h: 0.16})), openings, 'concrete', 0.04);
  for (const [, y1] of [[0, hE(765)], ...rows]) for (const t of cols) {
    segBand(b, F, t, y1 + 0.05, ww + 0.3, 0.22, 0.2, 0.04, 'pink');
    slab(b, F, t, y1 + 0.03, 0.26, 0.4, 0.07, 'concrete');
  }
  // the white attic: frieze with three small lights, scroll consoles over the piers, the crown moulding and the crest
  const fr0 = hE(305), top = hE(150);
  slab(b, F, tc, fr0, W, top - fr0, 0.18, 'concrete');
  for (const t of cols) sashWin(b, F, t, 1.05, hE(282), hE(255), {sill: false, transom: false, out: 0.18, panes: 2});
  for (const t of [t0 + 0.2, 8.85, 10.95, t1 - 0.2]) scrollConsole(b, F, t, fr0 - 0.1, 0.3, hE(190) - fr0 + 0.1, 0.45, 0.28, 0.12, 'concrete');
  slab(b, F, tc, hE(190), W + 0.2, 0.2, 0.5, 'concrete');
  slab(b, F, tc, hE(190) + 0.2, W + 0.35, top - hE(190) - 0.2, 0.62, 'concrete');
  const cr = 9.85;
  slab(b, F, cr, top, 1.5, 0.45, 0.4, 'concrete');
  segBand(b, F, cr, top + 0.45, 1.5, 0.35, 0.18, 0.4, 'concrete');
  slab(b, F, cr, top + 0.45, 0.55, hE(85) - top - 0.45, 0.35, 'concrete');
  slab(b, F, cr, hE(85) - 0.12, 0.75, 0.14, 0.45, 'concrete');
}

// ------------------------------------------------------------------------------------------- the striped corner building

const SA_ = [29.038, -28.593], SB_ = [14.288, -33.379];
const SL = Math.hypot(SB_[0] - SA_[0], SB_[1] - SA_[1]);
const SEDGES = [26, 28, 29, 30];
/** A chord distance along the striped front to the ring edge under it: its frame and the distance along that edge. */
function onStriped(tc: number): {F: Frame; t: number; len: number; i: number} {
  const p = [SA_[0] + ((SB_[0] - SA_[0]) * tc) / SL, SA_[1] + ((SB_[1] - SA_[1]) * tc) / SL];
  let best: {F: Frame; t: number; len: number; i: number; err: number} | null = null;
  for (const i of SEDGES) {
    const {f, len} = E(i);
    const t = (p[0] - f.origin[0]) * f.tangent[0] + (p[1] - f.origin[1]) * f.tangent[1];
    const err = Math.max(0, -t, t - len);
    if (!best || err < best.err) best = {F: f, t, len, i, err};
  }
  return best!;
}
/** Chord distances where the striped front changes edge. */
const SBREAKS = [0.05, 3.6, 6.8, 12.44, SL];
/** A slab on the striped front, split where it crosses an edge corner. */
function sSlab(b: BuildingTools, t0: number, t1: number, y: number, h: number, d: number, col: string, out = 0) {
  const cuts = [t0, ...SBREAKS.filter(x => x > t0 + 0.02 && x < t1 - 0.02), t1];
  for (let k = 0; k + 1 < cuts.length; k++) {
    const m = onStriped((cuts[k] + cuts[k + 1]) / 2), a = onStriped(cuts[k] + 0.001), c = onStriped(cuts[k + 1] - 0.001);
    // (ringFrame builds a new frame per call: compare edges by index)
    const ta = a.i === m.i ? a.t : 0, tb = c.i === m.i ? c.t : m.len;
    slab(b, m.F, (ta + tb) / 2, y, Math.abs(tb - ta), h, d, col, out);
  }
}

function striped(b: BuildingTools) {
  const at = (tc: number) => onStriped(tc);
  // dark stone ground storey and its ledge
  sSlab(b, 0.05, SL, 0, hS(990), 0.08, 'blue');
  sSlab(b, 0.05, SL, hS(1000), 0.21, 0.3, 'blue');
  // ground openings: arched recesses with barred windows, the shop window, the arched door
  for (const [x0, x1, y0, y1] of [[60, 150, 1140, 1065], [370, 445, 1140, 1070], [510, 580, 1140, 1070]] as const) {
    const m = at(px((x0 + x1) / 2)), w = px(x1 - x0);
    archBand(b, m.F, m.t, hS(y0) - 0.1, w + 0.5, hS(y1) - hS(y0) + 0.6, 0.18, 0.12, 'blue', 0.08, 6);
    for (const s of [-1, 1]) { slab(b, m.F, m.t + (s * w) / 4, hS(y0), w / 2 - 0.08, hS(y1) - hS(y0), 0.11, 'glass', 0.08); }
    for (let k = 0; k < 5; k++) slab(b, m.F, m.t - w / 2 + 0.1 + (k * (w - 0.2)) / 4, hS(y0), 0.03, hS(y1) - hS(y0), 0.16, 'green', 0.08);
  }
  { const m = at(px(260)); slab(b, m.F, m.t, hS(1190), px(120), hS(1060) - hS(1190), 0.11, 'glass', 0.08); slab(b, m.F, m.t, hS(1060), px(130), 0.12, 0.16, 'bronze', 0.08); }
  { const m = at(px(642)); archSlab(b, m.F, m.t, hS(1165), px(55), hS(1040) - hS(1165), 0.12, 'bronze', 0.08, 6); archBand(b, m.F, m.t, hS(1165), px(55) + 0.5, hS(1040) - hS(1165) + 0.3, 0.2, 0.12, 'blue', 0.08, 6); }
  // the oriel over the ground storey on the corner part: a three-light bay on a stone corbel, lead-capped
  { const m = at(px(98)), w = px(135), y0 = hS(975), y1 = hS(850);
    slab(b, m.F, m.t, y0 - 0.45, w - 0.3, 0.45, 0.55, 'blue');
    slab(b, m.F, m.t, y0, w, y1 - y0, 0.65, 'stone');
    for (const k of [-1, 0, 1]) slab(b, m.F, m.t + k * (w / 3), y0 + 0.2, w / 3 - 0.2, y1 - y0 - 0.5, 0.05, 'glass', 0.65);
    slab(b, m.F, m.t, y1, w + 0.1, 0.25, 0.72, 'slate'); }
  // window columns: [centre x, width x, [y0, y1, arched]...]
  const COLS: [number, number, [number, number, boolean][]][] = [
    [107, 75, [[700, 555, true], [470, 380, true]]],
    [258, 85, [[970, 755, true], [680, 530, false], [440, 330, true]]],
    [422, 95, [[970, 740, true], [645, 490, false], [410, 290, true]]],
    [545, 60, [[980, 790, true], [730, 580, false], [530, 420, false]]],
    [672, 85, [[985, 795, true], [725, 575, false], [505, 440, true]]],
  ];
  const openings: BandOpening[] = [];
  const jambs: {t: number; half: number; y0: number; y1: number; m: ReturnType<typeof onStriped>}[] = [];
  for (const [x, wx, rs] of COLS) {
    const m = at(px(x)), w = px(wx);
    for (const [ya, yb, arched] of rs) {
      const y0 = hS(ya), y1 = hS(yb);
      openings.push({t0: px(x) - w / 2 - 0.2, t1: px(x) + w / 2 + 0.2, y0: y0 - 0.3, y1: y1 + 0.15});
      if (arched) archSash(b, m.F, m.t, w, y0, y1);
      else { slab(b, m.F, m.t, y0 - 0.12, w + 0.36, y1 - y0 + 0.24, 0.045, 'stone'); sashWin(b, m.F, m.t, w, y0, y1, {sill: 'stone', out: 0.025, frame: 'dark', sash: 'dark'}); }
      // the two big first-floor arches carry a cream hood moulding round the surround
      if (arched && ya >= 970) archBand(b, m.F, m.t, y0 - 0.12, w + 0.62, y1 - y0 + 0.43, 0.13, 0.09, 'stone', 0, 6);
      jambs.push({t: px(x), half: w / 2 + 0.18, y0: y0 - 0.12, y1: y1 + (arched ? 0 : 0.12), m});
    }
  }
  // the three small arched lights over the oriel
  for (const k of [-1, 0, 1]) { const m = at(px(103 + k * 26)); archSash(b, m.F, m.t, 0.36, hS(835) + 0.3, hS(770) + 0.3); }
  openings.push({t0: px(60), t1: px(150), y0: hS(990), y1: hS(770)});
  // tile lunettes over the second-floor windows under the gable
  // (over the window head and its surround where the window below reaches higher; the courses stop round them)
  for (const [x, wx, head] of [[258, 85, 530], [422, 95, 490]] as const) {
    const m = at(px(x)), y = Math.max(hS(510), hS(head) + 0.24), h = hS(455) - hS(510), w = px(wx) + 0.3;
    patternPanel(b, m.F, m.t, y, w, h, ['0100100', '1011101', '0100100'], 'ochre', 'bronze', 0.04, 0.04);
    openings.push({t0: px(x) - w / 2 - 0.03, t1: px(x) + w / 2 + 0.03, y0: y - 0.03, y1: y + h + 0.03});
  }
  // speklagen: narrow cream courses with plain brick fields between, stopping at the windows. Measured on the rectified
  // 2021 chord (striped.jpg, brightness profiles of three brick piers): bands 7-9 px tall every 36-42 px at 50 px/m and
  // the 0.93 chord scale, i.e. 0.13 m courses at about 0.7 m centres, one at 10.87 m
  const rowsY: {y: number; h: number}[] = [];
  for (let y = 10.87 - 0.7 * Math.floor((10.87 - hS(985)) / 0.7); y < 17.3; y += 0.7) rowsY.push({y, h: 0.13});
  for (let k = 0; k + 1 < SBREAKS.length; k++) {
    const a = SBREAKS[k], c = SBREAKS[k + 1];
    for (const r of speklagen({t0: a, t1: c, bands: rowsY, openings, gap: 0.03})) sSlab(b, r.t0, r.t1, r.y, r.h, 0.03, 'stone');
  }
  // quoin blocks down the window jambs, midway between the courses, long and short in turn
  for (const j of jambs) {
    let k = 0;
    for (const r of rowsY) {
      const y = r.y + 0.35 - 0.07;
      if (y < j.y0 || y + 0.14 > j.y1) continue;
      const q = k++ % 2 ? 0.18 : 0.32;
      for (const s of [-1, 1]) slab(b, j.m.F, j.m.t + s * (j.half + q / 2), y, q, 0.14, 0.03, 'stone');
    }
  }
  // first-floor stone string course and the cornice line of the right part
  sSlab(b, 0.05, SL, hS(745) + 0.1, 0.2, 0.18, 'stone');
  sSlab(b, 12.0, SL - 0.05, 17.3, 0.3, 0.3, 'stone');
  // crown: the corner part's parapet with two pinnacles, the pointed gable with its pinnacle, the tower with its cap
  const top = 17.5;
  { const m = at(2.1), cap = Math.max(top, hS(280));
    slab(b, m.F, m.t, cap - 0.3, 3.7, 0.3, 0.45, 'stone');
    for (const s of [-1, 1]) { slab(b, m.F, m.t + s * 1.6, cap, 0.4, 0.6, 0.4, 'red'); pinnacle(b, m.F, m.t + s * 1.6, cap + 0.6, 0.4); } }
  // the 0.4 m return between ring edges 26 and 28: the plinth and the courses turn it
  { const {f, len} = E(27);
    slab(b, f, len / 2, 0, len, hS(990), 0.14, 'blue');
    for (const r of rowsY) slab(b, f, len / 2, r.y, len, r.h, 0.06, 'stone'); }
  { const m = at(6.1), w = 3.8, apex = hS(70);
    poly(b, m.F, m.t, top - 0.3, [[-w / 2, 0], [w / 2, 0], [w / 2, 0.6], [0, apex - top + 0.3], [-w / 2, 0.6]], 0.4, 'red');
    rake(b, m.F, m.t, w, top + 0.3, apex, 'stone');
    archSash(b, m.F, m.t, 0.7, top + 0.6, top + 2.0, 'stone', 0.4);
    pinnacle(b, m.F, m.t, apex - 0.1, 0.35);
    roofPrism(b, m.F, m.t, w, top + 0.3, apex - 0.2, 0.4, 4.5, 'slate'); }
  { const m = at(9.4), w = 2.6, eave = hS(190), apex = hS(18);
    slab(b, m.F, m.t, top - 0.3, w, eave - top + 0.3, 2.4, 'red', -2.03);
    for (let y = top + 0.2; y < eave - 0.2; y += 0.5) slab(b, m.F, m.t, y, w + 0.02, 0.16, 0.03, 'stone', 0.37);
    // shallow sink: a narrow bar sunk by the staggered depth is deeper than it is wide and reads as facing sideways
    const sk = getSink();
    setSink(0.03);
    for (const s of [-0.45, 0.45]) archSash(b, m.F, m.t + s, 0.42, eave - 1.3, eave - 0.4, 'stone', 0.37);
    setSink(sk, true);
    const cone = new T.ConeGeometry(w * 0.78, apex - eave - 0.6, 4, 1).rotateY(Math.PI / 4).translate(0, (apex - eave - 0.6) / 2, -0.8);
    put(b, m.F, cone, m.t, eave, 0, 'copper');
    slab(b, m.F, m.t, apex - 0.6, 0.08, 0.6, 0.08, 'copper', -0.84); }
  { const m = at(14.0); slab(b, m.F, m.t, top - 0.2, 3.0, 0.9, 0.35, 'red'); slab(b, m.F, m.t, top + 0.7, 3.1, 0.15, 0.45, 'stone'); }
}

/** A stone pinnacle: a square shaft with a pointed cap. */
function pinnacle(b: BuildingTools, F: Frame, t: number, y: number, w: number) {
  slab(b, F, t, y, w * 0.7, 0.55, w * 0.7, 'stone', 0.02);
  put(b, F, new T.ConeGeometry(w * 0.5, 0.7, 4, 1).rotateY(Math.PI / 4).translate(0, 0.35, w * 0.35), t, y + 0.55, 0, 'stone');
}

/** Stone copings along both rakes of a pointed gable of width w from the shoulders at y0 to the apex. */
function rake(b: BuildingTools, F: Frame, t: number, w: number, y0: number, apex: number, col: string) {
  const hw = w / 2, rise = apex - y0, L = Math.hypot(hw, rise), a = Math.atan2(rise, hw);
  for (const s of [-1, 1]) {
    const g = new T.BoxGeometry(L + 0.15, 0.18, 0.5).translate(0, 0.09, 0.25);
    g.rotateZ(s < 0 ? a : -a);
    g.translate((s * hw) / 2, y0 + rise / 2 - 0.05, 0);
    put(b, F, g, t, 0, -0.03, col);
  }
}

/** A pitched roof prism running back from a gable: eaves width w at y0, ridge y1, from d0 to d1 behind the wall plane. */
function roofPrism(b: BuildingTools, F: Frame, t: number, w: number, y0: number, y1: number, d0: number, d1: number, col: string) {
  const s = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, y1 - y0)]);
  put(b, F, new T.ExtrudeGeometry(s, {depth: d1 - d0, bevelEnabled: false}).translate(0, 0, -d1), t, y0, 0, col);
}

// ------------------------------------------------------------------------------------------------------------ the slot

function slot(b: BuildingTools) {
  const {f: F, len: L} = E(34);
  // the 2021 chord crop: a column of small windows, a glazed strip with red spandrels, a glazed ground storey
  const sc = (y: number) => +(((1200 - y) / 50) * SS).toFixed(2);
  for (const [ya, yb] of [[380, 305], [530, 455], [670, 595], [805, 735]]) sashWin(b, F, 0.6, 0.65, sc(ya), sc(yb), {sill: false, transom: false, panes: 1, sash: 'frame'});
  const gt = Math.min(L - 0.95, 2.1), gw = 1.6;
  for (const [ya, yb, col] of [[525, 440, 'glass'], [585, 525, 'bronze'], [665, 585, 'glass'], [725, 665, 'bronze'], [800, 725, 'glass'], [880, 800, 'bronze'], [945, 880, 'glass'], [1020, 945, 'bronze'], [1150, 1020, 'glass']] as const) {
    slab(b, F, gt, sc(ya), gw, sc(yb) - sc(ya), col === 'glass' ? 0.08 : 0.06, col);
  }
  for (const t of [gt - gw / 2, gt + gw / 2]) slab(b, F, t, sc(1150), 0.08, sc(440) - sc(1150), 0.12, 'green');
  for (const t of [1.2, 1.8, 2.4].filter(t => t < L - 0.3)) sashWin(b, F, t - 0.4, 0.5, sc(375), sc(290), {sill: false, transom: false, panes: 1, sash: 'frame'});
}

// ------------------------------------------------------------------------------------------------------- Amstelstraat

/** A frame for a distance along edges 5 and 6 (one straight 30 m run in the w01 crop, t from the west end). */
function onAmstelstraat(t: number): {F: Frame; t: number} {
  const e5 = E(5), e6 = E(6);
  return t <= e5.len ? {F: e5.f, t} : {F: e6.f, t: t - e5.len};
}
function aSlab(b: BuildingTools, t: number, y: number, w: number, h: number, d: number, col: string, out = 0) {
  const m = onAmstelstraat(t);
  slab(b, m.F, m.t, y, w, h, d, col, out);
}
function aWin(b: BuildingTools, t: number, w: number, y0: number, y1: number, o: SashOpts = {}) {
  const m = onAmstelstraat(t);
  sashWin(b, m.F, m.t, w, y0, y1, {frame: 'dark', sash: 'dark', panes: w > 1.2 ? 2 : 1, transom: false, sill: 'blue', ...o});
}

function amstelstraat(b: BuildingTools) {
  // the west wing's 3DBAG front stops at 15.5-16.7 m where the top storey stands behind it; the front rises to the gables
  // (one facing over the wing: the 3DBAG wall steps back 0.3 m at t 3.3-11.7, so the openings stand on this plane)
  const WO = 0.3, PAR = hA(122);
  // (0.6 thick, run 0.3 m back into the shell: the windows' staggered sinks, up to 0.31 m, stay inside it)
  aSlab(b, 13.26 / 2, 0, 13.26, PAR, 2 * WO, 'pink', -WO);
  aSlab(b, 13.26 + 1.87, 0, 3.74, PAR, 2 * WO, 'pink', -WO);
  // --- the west wing (t 0-17): window pairs on four rows, segmental bays under hoods on the top row, two pointed gables
  const pairs = [67, 162, 237, 342, 417, 522, 597, 705, 780];
  for (const x of pairs) for (const [ya, yb] of [[465, 370], [628, 535], [790, 698]]) aWin(b, px(x), 0.9, hA(ya), hA(yb), {out: WO});
  for (const x of [67, 705, 780]) aWin(b, px(x), 0.9, hA(305), hA(240), {out: WO});
  for (const [x0, x1] of [[165, 255], [335, 440], [510, 620]]) {
    const t = px((x0 + x1) / 2), w = px(x1 - x0);
    aSlab(b, t, hA(300), w + 0.3, 0.2, 0.3, 'blue', WO);
    // shallow sink: the 3DBAG roof of the storey behind meets the wall at this height
    const sk = getSink();
    setSink(0.02);
    aWin(b, t, w, hA(298), hA(258), {sill: false, out: WO});
    setSink(sk, true);
    aSlab(b, t, hA(258), w + 0.4, hA(215) - hA(258), 0.3, 'pink', WO);
  }
  for (const [x0, x1] of [[110, 285], [465, 640]]) {
    const t = px((x0 + x1) / 2), w = px(x1 - x0), m = onAmstelstraat(t), y0 = PAR;
    poly(b, m.F, m.t, y0 - 0.3, [[-w / 2, 0], [w / 2, 0], [0, hA(0) - y0 + 0.3]], WO, 'pink');
    rake(b, m.F, m.t, w, y0, hA(0), 'blue');
    sashWin(b, m.F, m.t, 0.75, hA(125), hA(65), {sill: false, transom: false, panes: 1, frame: 'dark', sash: 'dark', out: WO});
    roofPrism(b, m.F, m.t, w, y0, hA(0) - 0.15, 0.4, 5, 'slate');
  }
  // shop bays: dark red-brown frames, glass, a fascia
  for (const [x0, x1] of [[6, 92], [125, 265], [305, 445], [490, 630], [675, 810]]) {
    const t = px((x0 + x1) / 2), w = px(x1 - x0);
    aSlab(b, t, hA(1015), w, hA(865) - hA(1015), 0.06, 'bronze', WO);
    aSlab(b, t, hA(1000), w - 0.2, hA(880) - hA(1000), 0.11, 'glass', WO);
    for (const f of [-0.25, 0.25]) aSlab(b, t + f * w, hA(1000), 0.08, hA(880) - hA(1000), 0.16, 'bronze', WO);
    aSlab(b, t, hA(865), w + 0.1, hA(850) - hA(865) + 0.05, 0.12, 'bronze', WO);
  }
  aSlab(b, px(428), PAR - 0.2, px(844), 0.25, 0.25, 'blue', WO);
  // --- the hotel's back entrance (t 18.5-28.4)
  for (const [x0, x1] of [[925, 1055], [1265, 1390]]) aSlab(b, px((x0 + x1) / 2), hA(165), px(x1 - x0), hA(130) - hA(165), 0.05, 'glass');
  for (const x of [941, 989, 1035, 1112, 1160, 1207, 1277, 1325, 1374]) aWin(b, px(x), 0.5, hA(310), hA(230), {sill: false});
  for (const [ya, yb] of [[480, 400], [640, 555], [790, 715]]) {
    for (const [x, w] of [[940, 0.4], [1010, 1.4], [1295, 1.2], [1362, 0.5]] as const) aWin(b, px(x), w, hA(ya), hA(yb));
  }
  // the glazed bay: metal frame, glass, transoms
  { const t = px(1170), w = px(140), y0 = hA(795), y1 = hA(380);
    aSlab(b, t, y0, w + 0.1, y1 - y0, 0.3, 'green');
    aSlab(b, t, y0 + 0.1, w - 0.15, y1 - y0 - 0.2, 0.05, 'glass', 0.3);
    for (const f of [-0.25, 0, 0.25]) aSlab(b, t + f * w, y0, 0.06, y1 - y0, 0.1, 'green', 0.3);
    for (const ya of [470, 545, 625, 700]) aSlab(b, t, hA(ya), w, 0.08, 0.1, 'green', 0.3); }
  // fascia with gold letters and logo squares; glazed entrance front with two dark posts
  { const t = px(1155), w = px(450);
    aSlab(b, t, hA(870), w, hA(840) - hA(870), 0.25, 'green');
    const m = onAmstelstraat(t);
    letters(b, m.F, 'EDEN HOTEL AMSTERDAM', m.t + 0.3, hA(870) + 0.13, 0.25, 0.033, 0.04, 'gold');
    for (const x of [945, 1365]) aSlab(b, px(x), hA(866), 0.32, 0.32, 0.06, 'gold', 0.25);
    aSlab(b, t, hA(1015), w, hA(875) - hA(1015), 0.1, 'glass');
    for (const x of [1075, 1245]) aSlab(b, px(x), hA(1015), 0.35, hA(845) - hA(1015), 0.25, 'green');
    for (const x of [990, 1140, 1190, 1320]) aSlab(b, px(x), hA(1015), 0.06, hA(875) - hA(1015), 0.14, 'green'); }
}

// ---------------------------------------------------------------------------------------- the canal houses round the block

/**
 * The other exposed walls face yards and the backs of the canal houses on the quay (the review sheet shows the quay
 * houses standing in front of them): a brick facing (the 3DBAG walls step by a few decimetres along these runs, so the
 * windows stand on one plane) with white-framed windows on 2.8 m storeys at about 2.3 m centres and a stone coping.
 * Ring edge 25 (27 m) faces only the yards behind the quay houses and keeps the shell.
 */
function canalWalls(b: BuildingTools) {
  // [edge, wall top (3DBAG, m), bay pitch]
  const WALLS: [number, number, number][] = [[22, 14.8, 2.25], [18, 14.2, 2.4], [21, 14.7, 2.6], [17, 14.1, 2.3], [23, 14.8, 2.1], [60, 16.8, 2.4], [47, 14.4, 2.2], [53, 17.4, 2.4], [20, 14.5, 1.7], [7, 19.2, 2.5]];
  // runs where two 3DBAG walls of different heights meet (the gate reads the seam as open): no window column there
  const SEAMS: Record<number, [number, number][]> = {60: [[12.4, 14.8]], 17: [[6.1, 7.5]]};
  for (const [i, top, pitch] of WALLS) {
    const {f: F, len: L} = E(i);
    const n = Math.max(1, Math.floor((L - 0.6) / pitch)), t0 = (L - (n - 1) * pitch) / 2;
    for (let k = 0; k < n; k++) {
      const t = t0 + k * pitch;
      if ((SEAMS[i] ?? []).some(([a, c]) => t + 0.6 > a && t - 0.6 < c)) continue;
      for (let y = 1.3; y + 2.0 < top - 0.7; y += 2.8) {
        const out = wallOut(F, t - 0.7, t + 0.7, y - 0.3, y + 2.0);
        if (out !== null) sashWin(b, F, t, 1.15, y, y + 1.9, {sash: 'frame', sill: 'stone', transom: 0.68, out});
      }
    }
    slab(b, F, L / 2, top - 0.2, L, 0.3, 0.17 + Math.max(0, wallOut(F, 0, L, top - 0.3, top) ?? 0), 'stone');
  }
}

/**
 * How far the 3DBAG wall under a rectangle of a frame stands proud of the frame's plane (m): the largest offset of the
 * wall surfaces within 0.6 m of the plane that overlap the rectangle, so a window there stands on the outermost of them.
 * Null when the rectangle is not wholly on one wall offset band (a step of more than 0.12 m across it, or no wall).
 */
function wallOut(F: Frame, t0: number, t1: number, y0: number, y1: number): number | null {
  let lo = Infinity, hi = -Infinity;
  const spans: [number, number][] = [];
  for (const s of src.surfaces) {
    if (s.type !== 'WallSurface') continue;
    const r = s.rings[0];
    const ds = r.map(p => (p[0] - F.origin[0]) * F.n[0] + (p[2] - F.origin[1]) * F.n[1]);
    if (Math.max(...ds.map(Math.abs)) > 0.6) continue;
    const ts = r.map(p => (p[0] - F.origin[0]) * F.tangent[0] + (p[2] - F.origin[1]) * F.tangent[1]), ys = r.map(p => p[1]);
    if (Math.min(...ts) >= t1 || Math.max(...ts) <= t0 || Math.min(...ys) >= y1 || Math.max(...ys) <= y0) continue;
    if (Math.max(...ts) - Math.min(...ts) < 0.05) continue; // a return face across the plane
    lo = Math.min(lo, ...ds); hi = Math.max(hi, ...ds);
    if (Math.min(...ys) <= y0 + 0.05 && Math.max(...ys) >= y1 - 0.05) spans.push([Math.max(t0, Math.min(...ts)), Math.min(t1, Math.max(...ts))]);
  }
  if (hi === -Infinity || hi - lo > 0.12) return null;
  // the rectangle must be on wall over its whole width (a gap between two 3DBAG walls leaves it hanging)
  spans.sort((p, q) => p[0] - q[0]);
  let covered = 0, at = t0;
  for (const [a, c] of spans) { if (c > at) { covered += c - Math.max(a, at); at = c; } }
  if (covered < 0.97 * (t1 - t0)) return null;
  return Math.max(0, hi) + 0.02;
}
