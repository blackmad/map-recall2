import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {disc, getSink, poly, ringFrame, ringSlab, segBand, setSink, slab, type Frame} from './nearbar-kit';
import {arcPts, frameRing, mosaicPanel, signText, timberWindow, tube} from './wallen-more-kit';
import {cutShellOpenings, rectOutline, revealLining, type Outline} from './shell-openings';
import source from './condomerie-footprints.json';

/**
 * CONDOMERIE, Warmoesstraat 141, De Wallen (BAG pand 0363100012171794; gemeentelijk monument 328916, a nineteenth-century
 * front under a cornice with consoles): the world's first condom shop (1987) in the ground storey of a five-storey brick
 * house: a cream shopfront of four pilasters with the shop name in big letters each painted a different colour along the
 * fascia, two shop windows and a glazed door; above, three axes of tall white sash windows under segmental brick arches,
 * the middle axis with little iron balconies, iron railings across the top two storeys, and a deep white cornice and attic.
 *
 * Read from the rectified Gemeente Amsterdam panoramas b_20250108_1349_Track26_Sphere_00039 (2025-01-08),
 * recording_2025-07-03_03-29-47_02680 and _02679 (2025-07-03) at 100 px/m on the Warmoesstraat front (facade ring edge 0,
 * 5.91 m, faces 314 deg). The crops are datumed on an assumed 0.4 m NAP with the camera 2.44 m over its street, so their
 * 0 is the pavement (2.05 m NAP here); heights below are over the pavement. Per item in condomerie-inventory.json.
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const FRONT = 0;
const AXES = [1.15, 2.95, 4.75];
const WIN = 1.12;
/** Upper-storey sash rows: sill, head, railing across. */
const ROWS: [number, number, boolean][] = [[5.95, 8.4, false], [9.0, 11.4, false], [12.0, 14.0, true], [15.0, 16.8, true]];
/** The two shop windows (t from the viewer's left) and their frame width. */
const WINS: [number, number][] = [[0.65, 2.3], [4.15, 5.25]];
const SHOP_FW = 0.07;
/** The shell front's offset from the facade ring line (m, measured: surface 7 lies 1 cm behind it). */
const FACE = -0.0105;
/** Reveal depths (lane stickers 2026-12-17): the sash frames' backs 20 cm, the shop's upper lights 12 cm behind the frame line. */
const SASH_BACK = -0.2, LIGHT_BACK = -0.12;
/** Fascia letter colours left to right (2025-07-03 crop): red, yellow, green, blue, orange, purple, pink, light blue, green, red. */
const LETTERS = ['red', 'gold', 'green', 'blue', 'ochre', 'pink', 'red', 'copper', 'green', 'gold'];
/** Packet colours in the displays (the fascia palette without the pale blue, which here paints the lit interior). */
const PACKETS = ['red', 'gold', 'green', 'blue', 'ochre', 'pink', 'stone'];

export function buildCondomerie(_w: number, _d: number, b: BuildingTools) {
  const {f, len} = ringFrame(src.facadeRing, FRONT);
  // the sash windows and the shop's upper lights stand in openings cut through the 3DBAG front (window-sticker ratchet)
  addShell(b, {...src, surfaces: cutShellOpenings(src.surfaces, f, openings().map(o => o.outline))} as never, {wall: 'brick', roof: 'slate'});
  for (const o of openings()) revealLining(b, f, o.outline, FACE, o.back, o.lining);
  const sink0 = getSink();
  setSink(0);
  shopfront(b, f, len);
  upper(b, f);
  cornice(b, f, len);
  setSink(sink0);
}

/** The openings cut through the front: per light its outline, the depth its reveal reaches and the lining colour. */
function openings(): {outline: Outline; back: number; lining: string}[] {
  const out: {outline: Outline; back: number; lining: string}[] = [];
  // shop windows' and door's upper lights: inside their white frame rings, lined cream like the shopfront
  for (const [t0, t1] of WINS) out.push({outline: rectOutline(t0 + SHOP_FW, t1 - SHOP_FW, 3.17, 4.45 - SHOP_FW), back: LIGHT_BACK, lining: 'sandstone'});
  out.push({outline: rectOutline(3.25 - 0.58, 3.25 + 0.58, 3.17, 4.45), back: LIGHT_BACK, lining: 'sandstone'});
  for (const [y0, y1] of ROWS) for (const t of AXES) out.push({outline: rectOutline(t - WIN / 2, t + WIN / 2, y0, y1), back: SASH_BACK, lining: 'brick'});
  return out;
}

/**
 * The shopfront 0-5.05 m (lane sigfronts 2026-12-17, feedback 0f8e790d "custom store": the display windows were blank dark
 * glass). Read from the rectified 2025-07-03 crop (recording_2025-07-03_03-29-47_02680, 50 px/m) and the 2025-01-08 view with
 * the doors open; stations as before (t from the viewer's left). Cream pilasters (t 0.2-0.6, 2.38-2.62, 3.88-4.12, 5.3-5.7)
 * with moulded bases, capitals and a roundel at 2.47 m; two shop windows (t 0.65-2.3, 4.15-5.25) of a lit display 0.85-3.1 m
 * under a transom bar and dark upper lights to 4.45 m; dark recessed stall risers 0.05-0.63 m; the black shop door (t
 * 2.67-3.83) with its glazed panel, red notice and brass letter plate on a two-step stoop, a dark light over it; the fascia 4.6-5.05 m with
 * CONDOMERIE in multicoloured capitals and a capping moulding. In the windows: a black CONDOMERIE board with gold letters at
 * 2.47-2.73 m, rows of coloured packets on white shelves, a rainbow row of hanging packets and a white mannequin (left).
 */
function shopfront(b: BuildingTools, f: Frame, len: number) {
  const PIERS: [number, number][] = [[0.2, 0.6], [2.38, 2.62], [3.88, 4.12], [5.3, 5.7]];
  // the cream ground, piers, risers and fascia run 25 cm into the wall (lane stickers 2026-12-17): with no sink their backs
  // stood 1 cm off the shell, a hidden inward face round the upper lights that the window audit read as their wall
  setSink(0.25);
  // cream ground of the front where no window or door stands: the strips beside the outer piers, the band over the stall
  // risers, the jambs between pier and window, and the zone under the fascia
  for (const [t0, t1] of [[0, 0.2], [5.7, len]]) slab(b, f, (t0 + t1) / 2, 0, t1 - t0, 4.6, 0.06, 'sandstone');
  for (const [t0, t1] of [[0.6, 2.38], [4.12, 5.3]]) {
    slab(b, f, (t0 + t1) / 2, 0, t1 - t0, 0.85, 0.06, 'sandstone');
    slab(b, f, (t0 + t1) / 2, 4.45, t1 - t0, 0.15, 0.06, 'sandstone');
  }
  for (const [t0, t1] of [[0.6, 0.65], [2.3, 2.38], [4.12, 4.15], [5.25, 5.3]]) slab(b, f, (t0 + t1) / 2, 0.85, t1 - t0, 3.6, 0.06, 'sandstone');
  slab(b, f, 3.25, 4.45, 1.26, 0.15, 0.06, 'sandstone');
  // stall risers: dark panels 4 cm proud of the cream band
  for (const [t0, t1] of WINS) slab(b, f, (t0 + t1) / 2, 0.05, t1 - t0 - 0.16, 0.58, 0.04, 'greyBrick', 0.06);
  // piers: shaft, base, capital, roundel
  for (const [t0, t1] of PIERS) {
    const t = (t0 + t1) / 2, w = t1 - t0;
    slab(b, f, t, 0, w, 4.6, 0.18, 'sandstone');
    slab(b, f, t, 0, w + 0.08, 0.32, 0.24, 'sandstone');
    slab(b, f, t, 4.2, w + 0.08, 0.25, 0.24, 'sandstone');
    ringSlab(b, f, t, 2.47, 0.06, Math.min(0.12, w / 2 - 0.03), 0.05, 'stone', 0.18, 16);
    disc(b, f, t, 2.47, 0.03, 0.05, 'stone', 0.18);
  }
  setSink(0);
  for (const [t0, t1] of WINS) displayWindow(b, f, t0, t1, t0 < 1);
  door(b, f);
  // fascia, letters, capping moulding (unchanged)
  setSink(0.25);
  slab(b, f, len / 2, 4.6, len, 0.45, 0.16, 'sandstone', 0.06);
  slab(b, f, len / 2, 5.05, len + 0.1, 0.12, 0.26, 'sandstone', 0.06);
  setSink(0);
  signText(b, f, 'CONDOMERIE', len / 2, 4.66, 0.22, {width: 5.0, height: 0.34, d: 0.04, colour: 'red', colours: LETTERS});
}

/**
 * One shop window t0..t1: the lit display 0.85-3.1 m (warm interior, white shelves, rows of coloured packets, the black
 * CONDOMERIE board; the left window's rainbow row and mannequin), the white transom bar 3.1-3.17 m, the dark upper light to
 * 4.45 m and the white frame round both. Depths step 4 cm or more so no two facing planes sit 2-3 cm apart.
 */
function displayWindow(b: BuildingTools, f: Frame, t0: number, t1: number, left: boolean) {
  const t = (t0 + t1) / 2, w = t1 - t0, fw = SHOP_FW, iw = w - 2 * fw;
  // interior back wall (front 3 cm); the upper light's glass set 8 cm behind the frame line in its opening
  slab(b, f, t, 0.85 + fw, iw, 2.25 - fw, 0.03, 'concrete');
  slab(b, f, t, 3.17, iw, 1.28 - fw, 0.04, 'glass', LIGHT_BACK);
  // shelves and packets
  const rows: [number, number][] = left ? [[0.95, 0.5], [1.55, 0.18]] : [[0.95, 0.42], [1.45, 0.42], [1.95, 0.42]];
  rows.forEach(([y, h], k) => {
    // the left window's rows stop short of the mannequin
    const rw = left ? iw - 0.6 : iw - 0.08, rt = left ? t0 + fw + 0.04 + rw / 2 : t;
    mosaicPanel(b, f, rt, y, rw, h, PACKETS, {ground: 'concrete', cell: 0.11, fill: 0.72, d: 0.05, out: 0.03, seed: 11 + k + (left ? 0 : 7)});
    slab(b, f, rt, y - 0.04, rw + 0.04, 0.04, 0.12, 'frame');
  });
  // the name board with gold capitals
  slab(b, f, t + (left ? -0.08 : 0.02), 2.47, Math.min(1.15, iw - 0.1), 0.26, 0.04, 'bronze', 0.03);
  signText(b, f, 'CONDOMERIE', t + (left ? -0.08 : 0.02), 2.53, 0.07, {width: Math.min(1.0, iw - 0.2), height: 0.13, d: 0.04, colour: 'gold'});
  if (left) {
    // a rainbow row of hanging packets under the board, and the white mannequin torso at the right of the window
    mosaicPanel(b, f, t - 0.25, 2.17, 0.95, 0.2, PACKETS, {ground: 'concrete', cell: 0.06, fill: 1, d: 0.05, out: 0.03, seed: 5});
    const m = t1 - 0.42;
    slab(b, f, m, 1.1, 0.26, 0.36, 0.06, 'stone', 0.03);
    slab(b, f, m, 1.46, 0.34, 0.6, 0.06, 'stone', 0.03);
    slab(b, f, m, 2.06, 0.1, 0.08, 0.06, 'stone', 0.03);
    disc(b, f, m, 2.24, 0.1, 0.06, 'stone', 0.03);
  }
  // white frame round display and upper light, transom bar
  frameRing(b, f, t, 0.85 + fw, iw, 3.6 - 2 * fw, fw, 0.12, 'frame');
  slab(b, f, t, 3.1, iw, 0.07, 0.12, 'frame');
}

/** The black shop door t 2.67-3.83 on its two-step stoop (0-0.4 m), its glazed panel 1.05-2.85 m with the red notice, the white transom bar and the dark light over it to 4.45 m. */
function door(b: BuildingTools, f: Frame) {
  slab(b, f, 3.25, 0, 1.26, 0.2, 0.36, 'greyBrick');
  slab(b, f, 3.25, 0.2, 1.26, 0.2, 0.2, 'greyBrick');
  slab(b, f, 3.25, 0.4, 1.16, 2.7, 0.06, 'bronze');
  slab(b, f, 3.25, 1.05, 0.86, 1.8, 0.04, 'glass', 0.06);
  slab(b, f, 3.42, 2.3, 0.36, 0.5, 0.04, 'red', 0.1);
  slab(b, f, 3.25, 0.95, 0.3, 0.06, 0.04, 'gold', 0.06);
  slab(b, f, 3.25, 3.1, 1.26, 0.07, 0.12, 'frame');
  slab(b, f, 3.25, 3.17, 1.16, 1.28, 0.04, 'glass', LIGHT_BACK);
  frameRing(b, f, 3.25, 3.17, 1.16, 1.28, 0.05, 0.12, 'frame');
}

/** Four storeys of three white sash windows under segmental brick arches; little balconies on the middle axis of the second and third floors, a low railing on its first-floor window, and railings across every window of the top two storeys (2025 crops). */
function upper(b: BuildingTools, f: Frame) {
  ROWS.forEach(([y0, y1, rail], k) => {
    for (const t of AXES) {
      // the sash stands at the back of its brick reveal (frame back 20 cm, glass front 12 cm behind the frame line); the stone
      // sill stays on the wall face
      timberWindow(b, f, t, y0, WIN, y1 - y0, {cols: 2, rows: 2, rowWeights: [1, 0.9], frame: 'frame', sill: null, out: SASH_BACK});
      slab(b, f, t, y0 - 0.06, WIN + 0.12, 0.06, 0.12, 'stone');
      // segmental head: a white frame segment (0.15 m rise) over the sash, under the brick relieving arch
      const R = ((WIN * WIN) / 4 + 0.0225) / 0.3, a = Math.asin(WIN / 2 / R);
      poly(b, f, 0, 0, arcPts(t, y1 + 0.15 - R, R, Math.PI / 2 - a, Math.PI / 2 + a, 8), 0.06, 'frame', 0);
      segBand(b, f, t, y1 + 0.17, WIN + 0.3, 0.18, 0.22, 0.04, 'greyBrick');
      const middle = t === AXES[1];
      const balcony = middle && (k === 1 || k === 2);
      if (balcony) railing(b, f, t, y0, WIN + 0.2, 0.95, 0.35);
      else if (rail || (middle && k === 0)) railing(b, f, t, y0 + 0.15, WIN + 0.05, 0.6, 0.08);
    }
  });
}

/** An iron railing (top rail, bottom rail, bars every 12 cm) `w` wide, `h` tall from y, standing `out` off the wall (a balcony when out > 0.2, with its slab). */
function railing(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, out: number) {
  if (out > 0.2) slab(b, f, t, y - 0.08, w, 0.08, out + 0.05, 'stone');
  tube(b, f, [[t - w / 2, y + h], [t + w / 2, y + h]], 0.04, 0.04, 'bronze', out);
  tube(b, f, [[t - w / 2, y + 0.06], [t + w / 2, y + 0.06]], 0.03, 0.03, 'bronze', out);
  const n = Math.round(w / 0.12);
  for (let i = 0; i <= n; i++) tube(b, f, [[t - w / 2 + w * i / n, y], [t - w / 2 + w * i / n, y + h]], 0.025, 0.025, 'bronze', out);
}

/** The white entablature 17.0-19.0 m: a frieze, six consoles under the cornice and the attic band to the roof. */
function cornice(b: BuildingTools, f: Frame, len: number) {
  slab(b, f, len / 2, 17.0, len, 2.0, 0.08, 'stone');
  slab(b, f, len / 2, 17.0, len, 0.18, 0.16, 'stone', 0.08);
  slab(b, f, len / 2, 17.7, len, 0.6, 0.04, 'sandstone', 0.08);
  for (let i = 0; i < 6; i++) slab(b, f, 0.35 + i * (len - 0.7) / 5, 17.7, 0.3, 0.6, 0.36, 'stone', 0.08);
  slab(b, f, len / 2, 18.55, len + 0.1, 0.45, 0.12, 'stone', 0.08);
  slab(b, f, len / 2, 18.3, len + 0.1, 0.25, 0.55, 'stone', 0.08);
}
