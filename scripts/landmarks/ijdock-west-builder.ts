/**
 * IJdock, the rest of the island (2012): two more bespoke models on the 3DBAG LoD2.2 shells, with the gerechtshof-ijdok kit
 * (ijdock-builder.ts: every window cut into the shell wall it sits on, with reveals and the glass set back).
 *
 *  openbaar-ministerie-ijdok  IJdok 161-185, pand 0363100012239300: the Openbaar Ministerie block beside the court (Claus en
 *                     Kaan), a 45 m box of stacked claddings. The two water fronts (north-east and south-east) are tiled panels in
 *                     storey bands of light grey, beige and white over a dark basalt quay plinth, punched windows in a strict
 *                     2.4 m grid with storeys left blind, and two cut-out corner voids (a dark recess two storeys high at the
 *                     east corner, a terrace void under the south corner). The street front (south-west) is silver studded metal
 *                     with a 2.6 m grid of square windows, cantilevered over a recessed glass ground storey lettered
 *                     OPENBAAR MINISTERIE; a two-storey void at its west corner. The north front is white shingles.
 *
 * Window rectangles are read off rectified Gemeente Amsterdam panoramas (CC BY 4.0) at 20 px/m (artifacts/tall/<id>/, made by
 * the lane's tall-crop script from the facade-ring frames: t from the viewer's left, y up from the 3DBAG ground).
 * Native frame: x east, z south, metres from the BAG ring vertex average; y up from the 3DBAG ground.
 */
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {letters} from './nearbar-kit';
import {mergePlaneWalls, type Surf} from './canal-front-kit';
import {cut, faces, PLANE_TOL, Soup, split, type Col, type Face, type Src, type Win} from './ijdock-builder';
import omSource from './openbaar-ministerie-ijdok-footprints.json';

/** A crop rectangle in pixels (x0, x1 from the crop's left; top, bottom from its top) to a window in metres. */
const px = (x0: number, x1: number, top: number, bottom: number, o: {H?: number; ppm?: number; k?: number; frame?: boolean; depth?: number; back?: Col} = {}): Win => {
  const H = o.H ?? 48.5, ppm = o.ppm ?? 20, k = o.k ?? 1;
  return {t0: +(x0 / ppm * k).toFixed(2), t1: +(x1 / ppm * k).toFixed(2), y0: +((H - bottom / ppm) * k).toFixed(2), y1: +((H - top / ppm) * k).toFixed(2), frame: o.frame ?? true, ...(o.depth ? {depth: o.depth} : {}), ...(o.back ? {back: o.back} : {})};
};
/** Pixel grid: one window per (column left edge, row top), w x h pixels. */
const pxGrid = (cols: number[], rows: number[], w: number, h: number, o: {H?: number; k?: number} = {}): Win[] => rows.flatMap(r => cols.map(c => px(c, c + w, r, r + h, o)));
const range = (x0: number, pitch: number, n: number) => Array.from({length: n}, (_, k) => Math.round(x0 + pitch * k));

// ------------------------------------------------------------------------------------------------ Openbaar Ministerie

const OM = omSource as unknown as Src;

/** Storey bands per face (y cuts, m) and their cladding, bottom up, read off the crops' wall-only luminance profiles. */
const OM_BANDS: Record<number, {cuts: number[]; cols: Col[]}> = {
  // e2, the north-east water front (TMX7316010203-001587_pano_0000_000079, 2020-01-23)
  2: {cuts: [2.9, 9.6, 15.3, 23.05, 29.75, 36.75], cols: ['dark', 'white', 'stone', 'sandstone', 'stone', 'sandstone', 'stone']},
  // e1, the south-east water front (TMX7316010203-001973_pano_0000_000000, 2021)
  1: {cuts: [2.9, 11.25, 16.0, 34.5], cols: ['dark', 'white', 'sandstone', 'stone', 'sandstone']},
  // e3, the north front: white shingles over the quay plinth (TMX7316010203-001587_pano_0000_000072, 2020)
  3: {cuts: [2.9], cols: ['dark', 'white']},
};

/** e2 (43.1 m, NE): two groups of 1.65 m windows on a 2.4 m pitch, rows of 2.25 m on a 3.45 m pitch, storeys 6 and 10 blind. */
function omE2(): Win[] {
  const L = range(22, 47.9, 9), R = range(571, 47.4, 6), w = 33, h = 45;
  return [
    ...pxGrid([...L, ...R], [100, 168, 238, 307, 530, 598, 667], w, h),
    ...pxGrid([...L.slice(3), ...R], [379], w, h),
    ...pxGrid([L[8], ...R], [461], w, h),
    ...pxGrid([L[8], ...R], [740], w, 36),                     // the lowest row stops at the white band (9.7 m)
    px(275, 347, 460, 500),                                     // the long window in the blind beige storey
    px(18, 308, 781, 893),                                      // the restaurant's glazing on the quay
    px(405, 440, 853, 896), px(585, 690, 853, 896),
    {...px(7, 152, 379, 498), depth: 4.0, back: 'dark', frame: false},   // the corner void, two storeys high
  ];
}
/** e1 (18 m, SE): windows scattered over the bands, the corner void at the east end and the terrace void at the south end. */
function omE1(): Win[] {
  return [
    px(30, 65, 105, 148), px(187, 221, 103, 146), px(165, 211, 183, 277),
    px(33, 68, 307, 350), px(128, 163, 307, 350), px(177, 212, 307, 350), px(285, 320, 307, 350),
    px(33, 68, 377, 420), px(213, 247, 377, 420),
    px(35, 175, 465, 505),
    px(35, 68, 537, 577), px(287, 320, 537, 577),
    px(180, 212, 604, 645), px(6, 70, 668, 708),
    px(252, 297, 778, 888),
    {...px(285, 352, 377, 493), depth: 4.0, back: 'dark', frame: false},
    {...px(10, 158, 749, 904), depth: 6.0, back: 'dark', frame: false},
  ];
}
/** e3 (21.4 m, N): pairs of 1.65 m windows 7.2 m apart on ten storeys (the west half is hidden by the office tower; the pairs run on). */
function omE3(len: number): Win[] {
  const out: Win[] = [];
  const cols = [25, 73, 168, 217, 312, 361];
  for (const top of [98, 168, 238, 308, 378, 457, 527, 597, 667, 737]) for (const c of cols) {
    const win = px(c, c + 33, top, top + 42);
    // the two top storeys at the west end are the corner void
    if (win.t1 > len - 7.5 && win.y0 > 37) continue;
    out.push(win);
  }
  // the scan splits this wall at t = 18.1; the void is cut in the long piece only: the corner is acute (62 deg), so a 4 m deep
  // recess any nearer it would come out through the street front
  out.push({t0: len - 7.3, t1: 17.95, y0: 37.4, y1: 44.45, depth: 4.0, back: 'dark', frame: false});
  return out;
}
/**
 * The south-west street front: one 3DBAG wall 40.8 m long and, after a 0.2 m jog at t = 40.9, a 12.2 m one (BAG edges e4 and e0
 * do not follow the scan's split, so the front is laid in the long wall's own frame). 1.9 x 2.3 m windows on a 2.56 m grid (e4
 * crop: 13 columns from 3.85 m), nine storeys from the 8.3 m soffit; the jog falls between two columns.
 */
function omSW(len: number): Win[] {
  const out: Win[] = [];
  for (let r = 0; r < 9; r++) {
    const y0 = 10.85 + 3.77 * r;
    for (let k = 0; k < 19; k++) {
      const t = 3.85 + 2.56 * k;
      if (t < 8.0 && r >= 7) continue;                     // the void at the west corner (e4 crop, the top two storeys)
      if (r === 3 && t > 35.5 && t < 45.3) continue;      // the half-blind storey at the south end (e0 crop)
      out.push({t0: t - 0.95, t1: t + 0.95, y0, y1: y0 + 2.3, frame: true});
    }
  }
  // the west corner is acute (62 deg): recesses start 2.2 m (the void) and 1.7 m (the glass storey) in from it so they stay inside
  out.push({t0: 2.2, t1: 7.4, y0: 37.4, y1: 44.45, depth: 4.0, back: 'dark', frame: false});
  // the recessed glass ground storey under the cantilevered block, on both walls
  out.push({t0: 1.7, t1: 40.65, y0: 0.15, y1: 8.3, depth: 3.0}, {t0: 41.2, t1: len - 0.3, y0: 0.15, y1: 8.3, depth: 3.0});
  return out;
}
/** The street front's frame: along the scan's 40.8 m wall from its west end, outward to the south-west. */
function swFace(src: Src): Face {
  const a = [-19.83, -22.09], c = [-0.63, 13.86], end = [5.29, 24.67];
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]), tangent: [number, number] = [(c[0] - a[0]) / L, (c[1] - a[1]) / L];
  const n: [number, number] = [-tangent[1], tangent[0]];
  const len = (end[0] - a[0]) * tangent[0] + (end[1] - a[1]) * tangent[1];
  const ys = src.surfaces.filter(x => x.type === 'WallSurface').flatMap(x => x.rings[0].map(p => p[1]));
  return {F: {origin: [a[0], a[1]], tangent, n}, len, edge: null, low: 0, top: Math.max(...ys)};
}

export function buildOpenbaarMinisterieIjdok(_w: number, _d: number, b: BuildingTools) {
  const s = new Soup();
  let surfaces: Surf[] = OM.surfaces;
  const fs = faces(OM);
  for (const f of fs) surfaces = mergePlaneWalls(surfaces, f.F, {planeTol: PLANE_TOL});
  const colour = new Map<Surf, Col>();
  for (const f of fs) {
    const spec = f.edge !== null ? OM_BANDS[f.edge] : undefined;
    if (!spec) continue;
    const band = new Map<Surf, number>();
    surfaces = split(surfaces, f.F, 'y', spec.cuts, band);
    for (const [x, k] of band) colour.set(x, spec.cols[k]);
  }
  // the silver street front and anything unbanded
  const col = (w: Surf): Col => colour.get(w) ?? 'concrete';
  let dropped = 0;
  for (const f of fs) {
    let wins: Win[] = [];
    if (f.edge === 2) wins = omE2();
    else if (f.edge === 1) wins = omE1();
    else if (f.edge === 3) wins = omE3(f.len);
    const r = cut(s, surfaces, f.F, wins, col);
    surfaces = r.rest; dropped += r.dropped;
    if (process.env.IJDOCK_DEBUG) console.log('om face', f.edge, f.len.toFixed(1), f.low.toFixed(1), f.top.toFixed(1), 'wins', wins.length, 'dropped', r.dropped, JSON.stringify(r.missed));
  }
  const sw = swFace(OM);
  {
    const r = cut(s, surfaces, sw.F, omSW(sw.len), col);
    surfaces = r.rest; dropped += r.dropped;
    if (process.env.IJDOCK_DEBUG) console.log('om sw', sw.len.toFixed(1), 'dropped', r.dropped, JSON.stringify(r.missed));
  }
  if (process.env.IJDOCK_DEBUG) console.log('openbaar-ministerie-ijdok openings dropped', dropped);
  addShell(b, {surfaces: surfaces as Surface[], nativeRing: OM.nativeRing}, {
    wall: 'concrete', roof: 'slate',
    wallFor: w => col(w as Surf),
    roofFor: () => 'slate',
  });
  // OPENBAAR MINISTERIE on the recessed glass ground storey of the street front (0.8 m capitals, 12.4-26 m along)
  letters(b, sw.F, 'OPENBAAR MINISTERIE', 19.2, 4.0, -3.0, 0.115, 0.04, 'dark');
  s.flush(b);
}
