import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, type Front, type Src, type Win, type Zone} from './hand-block-kit';
import type {Col, OpenOpts} from './modern-front-kit';
import source from './hva-wibautstraat-3-footprints.json';

/**
 * Hogeschool van Amsterdam, Wibautstraat 3 (BAG pand 0363100012241500, 2015; 27,905 m2 education): the HvA's new building on the site of the
 * demolished Wibauthuis, a stepped red-brown brick block (podium 29.4 m, shoulders 38.7 and 40.2 m, towers 49.5 and 55.7 m on the
 * north-west) with a glazed, louvred two-storey base. The architect is not identified in the sources found (BAG names none), so the
 * building is ordinary: no landmark card. Massing is the 3DBAG LoD2.2 shell (native east/south metres from the BAG centroid).
 * Rhythm read from rectified municipal panoramas (artifacts/landmark-lanes/hva-wibautstraat-3, archived in map-recall2-source-data
 * models/hva-wibautstraat-3/files; `s` runs from the viewer's left as in hand-block-kit, 20 px/m):
 *  - west front on Wibautstraat (walls 132 and 235, 48 m, ref-west.jpg, 2020-2022): a glazed ground storey under a canopy at 6 m, a
 *    louvred storey (6.3-8.6 m) and a 3.2 m glass band (9.3-12.5 m) in brick piers on a 5.8 m pitch; then ribbon windows of 2.4 m
 *    height on a 3.5 m storey pitch from sill 14.5 m, of 1.3 m lights in light grey frames, with a wide brick pier at s 32-35.8 holding
 *    one narrow light;
 *  - east side walls (ref-east-*.jpg, 2016): continuous glazed louvred base to 12.4 m under the ribbon storeys;
 *  - south and north walls (ref-south.jpg, ref-north.jpg): the same brick grid with glazed, louvred ground floor.
 * Regridded 2026-12-06 (lane regrid-modern-20261206): the ribbons were sticker quads on the unholed shell, each ribbon cut into its
 * own count of panes, so the light width stepped from wall to wall (2.0-2.3 m) and every pane stood 9 cm proud. Now every
 * rectangular wall is a holed face (hand-block-kit): openings of three 1.3 m lights in a 4.0 m bay, set 25 cm into the brick, one
 * grid per straight wall (`runGrid`), the west front on one measured grid.
 * INFERRED: every wall without a photograph (inner volumes, the shoulders above 32 m which no panorama reaches): the same storeys and
 * bay. Not modelled: the sunshade louvre depth, entrance canopies' structure, signage (UNIVERSITY STORE, "U" logos), roof plant.
 */
const src = source as unknown as Src;
const RED: Col = 'red', FRAME: Col = 'frame';
/** Ribbon storeys: sills from 14.5 m on a 3.5 m pitch, 2.4 m lights; listed to the top of the 55.7 m tower (rows above a wall are skipped). */
const RIBBON_SILLS = Array.from({length: 12}, (_, k) => 14.5 + 3.5 * k);
const RH = 2.4;
/** Ribbon bay: three 1.3 m lights per opening, a 22 cm brick pier between openings (the audit merges lights closer than 20 cm). */
const BAY = 4.0, GAP = 0.22;
const RIBBON: OpenOpts = {cols: 3, depth: 0.25, frame: FRAME};
/** Glazed base bays between brick piers: 4.6 m openings on a 5.8 m pitch (west). */
const BASE_BAY = 5.8, BASE_W = 4.6;

// ---- west front (walls 132, 235: one line from the north end) ----------------------------------------------------------
const W0: [number, number] = [-19.755, 10.591], W1: [number, number] = [-3.278, 55.908];
const WL = Math.hypot(W1[0] - W0[0], W1[1] - W0[1]);
/** The wide brick pier with its single narrow light (photo s 32.0-35.8). */
const PIER: [number, number] = [32.0, 35.8];
const westWins = (): Win[] => {
  const out: Win[] = [];
  // one ribbon grid from the north end, columns clear of the wide pier
  for (let s = 0.4 + BAY / 2; s + (BAY - GAP) / 2 <= WL - 0.4; s += BAY) {
    if (s + (BAY - GAP) / 2 > PIER[0] && s - (BAY - GAP) / 2 < PIER[1]) continue;
    for (const y of RIBBON_SILLS) out.push({s, w: BAY - GAP, y: [y, y + RH], o: RIBBON});
  }
  for (const y of RIBBON_SILLS) out.push({s: 32.45, w: 0.6, y: [y, y + RH], o: {depth: 0.25, frame: FRAME}});
  // the base: ground glazing, the louvred storey and the glass band share the brick piers on one 5.8 m pitch
  for (let s = 0.4 + BASE_W / 2; s + BASE_W / 2 <= WL - 0.4; s += BASE_BAY) {
    out.push({s, w: BASE_W, y: [9.3, 12.5], o: {cols: 2, depth: 0.25, frame: FRAME}});
    out.push({s, w: BASE_W, y: [6.3, 8.6], o: {cols: 2, depth: 0.25, frame: FRAME, back: 'dark', bars: [0.4, 0.8, 1.2, 1.6, 2.0]}});
    out.push({s, w: BASE_W, y: [0.6, 5.2], o: {cols: 2, depth: 0.3, frame: 'dark', bars: [3.4]}});
  }
  return out;
};
const WEST: Front = {tag: 'west', a: W0, b: W1, n: [-0.9398, 0.3418], segs: [{s: [0, WL], bands: [[99, RED]], wins: westWins()}]};

/** Every other wall: the glazed louvred base on ground walls, then the ribbon storeys (one bay along each straight wall). */
function zone(w: {yb: number; yt: number}): Zone {
  const rows: Zone['rows'] = RIBBON_SILLS.map(y => ({y: [y, y + RH] as [number, number], pitch: BAY, gap: GAP, o: RIBBON}));
  if (w.yb < 0.5) {
    const top = Math.min(w.yt - 1.4, 11.8);
    if (top - 0.8 > 2) rows.push({y: [0.8, top], pitch: 2.6, gap: GAP, o: {cols: 1, depth: 0.3, frame: FRAME, bars: top > 9 ? [4.0, 4.8, 5.3, 8.9, 9.5] : []}});
  }
  return {bands: [[99, RED]], rows};
}

export function buildHvaWibautstraat3(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}) {
  buildHandBlock(b, {
    src, fronts: [WEST], wall: RED, roof: 'concrete', ledge: RED, setbackAbove: 99,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: w => zone(w), runGrid: {endClear: 0.4},
  });
}
