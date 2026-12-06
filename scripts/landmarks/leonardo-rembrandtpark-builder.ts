import type {BuildingTools} from './cultural-builders';
import {Acc, flatLetters} from './tier-kit';
import {bar, buildBlocks, frameOfFace, gridOpenings, type Block, type Face, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * Leonardo Hotel Amsterdam Rembrandtpark and Hotelschool The Hague, Staalmeesterslaan 410-416 (the Rembrandtpark Gebouw:
 * offices built 1970-1973, ZZDP; converted 2010-2012 by ZZDP Architecten into a 446-room hotel in the tower and the
 * Amsterdam branch of Hotelschool The Hague in the low-rise; skyscraperpage.com b10439, rvo.nl "Rembrandtpark Building",
 * vastint.eu). BAG pand 0363100012148630 (bouwjaar 1972, 20 storeys). Native east/south metres from the BAG ring vertex
 * average (leonardo-rembrandtpark-footprints.json), y above the 3DBAG ground.
 *
 * Plan and heights from the 3DBAG LoD2.2 shell: the 25 x 49 m tower to 67.4 m with its plant crown to 71 m, the
 * 101 x 61 m low-rise to 12.8 m round two courtyards with a 17.3 m spine between them, and the parking deck over the rest
 * of the BAG ring.
 *
 * Fronts (leonardo-rembrandtpark-inventory.json), from Gemeente Amsterdam panoramas 2025_09_25_08_37_35_00743 (tower
 * south front, rectified), 2025_09_25_08_37_35_00753 (tower west), 2025_09_25_08_03_55_00864 (low-rise north) and
 * TMX7316010203-002500_pano_0000_001142 (low-rise west):
 *  - tower: every storey a deep projecting band of brown exposed-aggregate concrete on small pale brackets, one at every
 *    pier; under it a row of windows between dark brown piers on a 2.1 m bay (12 bays on the ends, 23 on the long sides);
 *    the glazed double-height lobby with the entrance canopy on the south end; a plant crown;
 *  - low-rise: grey exposed-aggregate concrete, two rows of windows in deep square frames on a 2.5 m bay over a recessed
 *    glazed ground storey, a tall blank parapet; HOTELSCHOOL THE HAGUE letters over the north entrance.
 */
const LOBBY = 6.4, TOP = 67.4, STOREY = (TOP - LOBBY) / 19, BAND = 1.15, BAND_OUT = 0.9;
const TOWER: PlanPoint[] = [[-16.19, 18.18], [9.08, 17.68], [9.85, 66.92], [-15.59, 67.22]];
const LOW: PlanPoint[] = [[-70.28, -65.75], [30.38, -66.87], [30.97, -18.78], [31.35, -6.52], [-68.66, -5.62], [-69.05, -33.82]];
const COURT_A: PlanPoint[] = [[-51.32, -18.66], [-51.57, -51.41], [-21.22, -52.59], [-20.99, -19.14]];
const COURT_B: PlanPoint[] = [[-5.45, -20.08], [-5.63, -52.93], [8.31, -53.07], [12.63, -50.4], [12.89, -24.32], [9.47, -19.27]];
const SPINE: PlanPoint[] = [[-20.99, -19.14], [-21.22, -52.59], [-5.63, -52.93], [-5.45, -20.08]];
/** The raised parking deck south of the low-rise (panorama 2025_09_25_08_37_35_00757: cars behind a low concrete wall), short of
 *  the tower's free-standing south half; the BAG ring's east strip is grass over the garage ramp (2025_09_25_08_37_35_00708). */
const DECK: PlanPoint[] = [[31.35, -6.52], [31.7, 37.9], [9.53, 38.12], [-15.86, 38.39], [-79.05, 39.1], [-79.45, -5.5]];
const PLANT: PlanPoint[] = [[-7.9, 26.9], [1.7, 26.9], [1.7, 57.8], [-7.9, 57.8]];

const BLOCKS: Block[] = [
  {id: 'deck', ring: DECK, base: 0, top: 0.9, roof: 'greyBrick'},
  {id: 'lobby', ring: TOWER, base: 0, top: LOBBY, roof: false},
  {id: 'tower', ring: TOWER, base: LOBBY, top: TOP},
  {id: 'plant', ring: PLANT, base: TOP, top: 71.0},
  {id: 'low', ring: LOW, base: 0, top: 12.8, holes: [COURT_A, COURT_B]},
  {id: 'spine', ring: SPINE, base: 12.8, top: 17.3},
];
const storeyRows = (): [number, number][] => Array.from({length: 19}, (_, k): [number, number] => [LOBBY + k * STOREY + BAND + 0.12, LOBBY + (k + 1) * STOREY - 0.08]);

/** One projecting band per storey round the tower; each face's band runs on past its viewer's-right corner by its depth, so the corner square is closed once. */
function towerBands(acc: Acc, f: Face, kept: Op[]) {
  for (let k = 0; k < 19; k++) {
    const y0 = LOBBY + k * STOREY;
    bar(acc, 'concrete', f, -BAND_OUT, f.L, y0, y0 + BAND, 0, BAND_OUT);
  }
  // pale brackets under every band at every pier line (between neighbouring openings of a row)
  const first = kept.filter(o => Math.abs(o.y0 - storeyRows()[0][0]) < 1e-6).map(o => [o.t0, o.t1]).sort((a, b) => a[0] - b[0]);
  const piers = [first[0][0] - 0.2, ...first.slice(1).map((o, i) => (first[i][1] + o[0]) / 2), first[first.length - 1][1] + 0.2];
  for (let k = 1; k < 19; k++) {
    const y = LOBBY + k * STOREY;
    for (const t of piers) bar(acc, 'stone', f, t - 0.12, t + 0.12, y - 0.32, y, 0, BAND_OUT - 0.15, {top: false, bottom: true});
  }
}

export function buildLeonardoRembrandtpark(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  buildBlocks(b, acc, BLOCKS, (bl, f, hole) => {
    if (bl.id === 'deck' || bl.id === 'spine') return {wall: 'greyBrick', ops: []};
    if (bl.id === 'plant') return {wall: 'sandstone', ops: []};
    if (bl.id === 'lobby') return {wall: 'bronze', ops: gridOpenings(f.L, {bay: 2.1, pier: 0.12, rows: [[0.05, LOBBY - 0.2]], depth: 0.3, margin: 0.3, back: 'glass', rev: 'dark'})};
    if (bl.id === 'tower') {
      const ops = gridOpenings(f.L, {bay: 2.1, pier: 0.42, rows: storeyRows(), depth: 0.3, margin: 0.35, back: 'glass', rev: 'dark'});
      return {wall: 'brick', ops, extra: towerBands};
    }
    // low-rise: courtyard faces plainer (one row of windows per storey on the same bay)
    const ops = [
      ...gridOpenings(f.L, {bay: 2.5, pier: 0.35, rows: [[0.05, 4.0]], depth: hole ? 0.3 : 1.2, margin: 1.0, back: 'glass', rev: 'dark'}),
      ...gridOpenings(f.L, {bay: 2.5, pier: 0.6, rows: [[5.2, 7.5], [8.2, 10.5]], depth: 0.45, margin: 1.0, back: 'glass', rev: 'greyBrick'}),
    ];
    const north = !hole && f.n[1] < -0.9 && f.L > 60;
    return {wall: 'greyBrick', ops, extra: north ? (a, ff) => flatLetters(a, frameOfFace(ff), 'HOTELSCHOOL THE HAGUE', ff.L / 2 - 6, 4.35, 0.05, 0.12, 'stone') : undefined};
  }, 'slate', 'concrete');
  // the red Leonardo logo panels on the plant crown (north and south ends)
  for (const [x, z, n] of [[-3.1, 26.85, -1], [-3.1, 57.85, 1]] as [number, number, number][]) b.box(x, 68.0, z + n * 0.06, 2.4, 2.4, 0.12, 'red');
  // entrance canopy on the south end
  b.box(-3.0, 3.6, 67.75, 12.0, 0.35, 1.7, 'bronze');   // from inside the lobby wall, within 1.5 m of the footprint (audit far-outside)
  acc.flush();
}
