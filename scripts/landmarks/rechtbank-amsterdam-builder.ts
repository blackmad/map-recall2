import type {BuildingTools} from './cultural-builders';
import {Acc} from './tier-kit';
import {bar, buildBlocks, gridOpenings, type Block, type Face, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * Rechtbank Amsterdam, Parnassusweg 280, Zuidas (KAAN Architecten, for the Rijksvastgoedbedrijf through the NACH consortium;
 * completed 2020, in use from 2021; nl.wikipedia "Rechtbank Amsterdam", baunetzwissen.de "Gerichtsgebäude in Amsterdam").
 * BAG pand 0363100012252557 (bouwjaar 2022, 13 storeys). Native east/south metres from the BAG ring vertex average
 * (rechtbank-amsterdam-footprints.json), y above the 3DBAG ground.
 *
 * "Two interlocking cuboids" of about 50 m (baunetz): the 3DBAG LoD2.2 roof is one 54.2 m plane over the union of a north-east
 * and a south-west block, with a light well in each (floors at 33.1 m and 37.7 m). The north-west and south-east corners of
 * the BAG parcel are left open as green outdoor rooms behind a pale stone parapet; Nicole Eisenman's bronze "Love or
 * Generosity" stands by the pond in the south-east one.
 *
 * Fronts (rechtbank-amsterdam-inventory.json), from Gemeente Amsterdam panoramas recording_2025-09-29_16-00-26_00645 (west,
 * rectified), recording_2025-09-29_16-00-26_00668 (north), recording_2025-09-29_14-53-32_02346 / _02354 (east and the
 * south-east garden): a dark bronze frame grid that "densifies upwards in three sections" (baunetz): four tall rows of wide
 * panes on a 4.5 m bay for the public floors, two rows at half the bay for the transition floors, four rows of
 * narrow fins at a quarter of the bay for the offices; pale stone fins over the public floors facing the south-east garden.
 */
const OUTER: PlanPoint[] = [[37.52, -41.66], [-25.89, -37.76], [-25.39, -16.18], [-46.62, -15.06], [-45.93, -3.12], [-42.83, 50.53],
  [0.10, 48.16], [-2.31, 4.72], [13.01, 3.87], [32.91, 2.76], [41.45, 2.17], [39.03, -41.31]];
const WELL_A: PlanPoint[] = [[-14.1, -14.4], [-2.4, -15.3], [-2.4, -18.1], [3.1, -18.4], [3.3, -26.2], [24.7, -27.6], [25.9, -21.1], [26.2, -9.6], [-2.4, -8.2], [-2.4, -11.3], [-13.4, -11.1]];
const WELL_B: PlanPoint[] = [[-27.0, 8.3], [-27.3, 6.3], [-14.5, 5.1], [-13.3, 31.2], [-15.4, 35.1], [-31.3, 35.6], [-32.5, 12.7], [-27.6, 12.3]];
/** BAG ring; its north, east and south edges lie on or near the building's fronts, so it is drawn 0.3 m out (a coplanar parapet z-fought the glass). */
const PARCEL: PlanPoint[] = [[41.75, 2.14], [39.33, -41.34], [38.58, -42.03], [-26.47, -38.38], [-68.489, -35.783], [-63.618, 51.664], [-43.2, 50.84], [0.31, 48.44], [43.854, 45.73]];
const TOP = 54.2, PARAPET = 1.8;

const BLOCKS: Block[] = [
  {id: 'court', ring: OUTER, base: 0, top: TOP, holes: [WELL_A, WELL_B]},
  {id: 'well-a', ring: WELL_A, base: 0, top: 33.1, roof: 'green'},
  {id: 'well-b', ring: WELL_B, base: 0, top: 37.7, roof: 'green'},
  {id: 'parcel', ring: PARCEL, base: 0, top: PARAPET, roof: 'green'},
];
const BASE: [number, number][] = [[0.3, 5.6], [5.95, 10.9], [11.25, 16.2], [16.55, 21.7]];
const MID: [number, number][] = [[22.4, 28.0], [28.5, 34.1]];
const UPPER: [number, number][] = [[35.1, 39.2], [40.0, 44.1], [44.9, 49.0], [49.8, 53.7]];
const G = {back: 'glass' as const, rev: 'bronze' as const};

/** Faces on the south-east garden: the east front of the south-west block and the south front of the north-east block. */
function onGarden(f: Face) {
  const mx = (f.a[0] + f.b[0]) / 2, mz = (f.a[1] + f.b[1]) / 2;
  return (f.n[0] > 0.9 && mx > -5 && mx < 3 && mz > 4) || (f.n[1] > 0.9 && mz > 1 && mz < 6 && mx > -3);
}
/** Pale stone fins in front of the public-floor grid: one on every pier line between neighbouring openings. */
function stoneFins(acc: Acc, f: Face, kept: Op[]) {
  const row = kept.filter(o => Math.abs(o.y1 - BASE[1][1]) < 1e-6).sort((a, b) => a.t0 - b.t0);
  for (let i = 1; i < row.length; i++) {
    const t = (row[i - 1].t1 + row[i].t0) / 2;
    bar(acc, 'stone', f, t - 0.3, t + 0.3, PARAPET, BASE[3][1] + 0.2, 0, 0.55);
  }
}

export function buildRechtbankAmsterdam(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  buildBlocks(b, acc, BLOCKS, (bl, f, hole) => {
    if (bl.id === 'parcel') return {wall: 'stone', ops: []};
    if (bl.id.startsWith('well-')) return {wall: 'bronze', ops: []};
    const ops: Op[] = [
      ...(hole ? [] : gridOpenings(f.L, {bay: 4.5, pier: 0.35, rows: BASE, depth: 0.35, margin: 0.3, ...G})),
      ...gridOpenings(f.L, {bay: 2.25, pier: 0.28, rows: MID, depth: 0.5, margin: 0.3, ...G}),
      ...gridOpenings(f.L, {bay: hole ? 2.25 : 1.125, pier: 0.32, rows: UPPER, depth: 0.6, margin: 0.3, ...G}),
    ];
    return {wall: 'bronze', ops, extra: !hole && onGarden(f) ? stoneFins : undefined};
  }, 'slate', 'bronze');
  // the pond and Nicole Eisenman's "Love or Generosity" (2020) in the south-east garden: a stooping bronze figure about 5 m tall
  b.box(24.0, PARAPET, 22.0, 16.0, 0.15, 9.0, 'blue');
  const fx = 12.0, fz = 20.0, y = PARAPET;
  b.box(fx - 0.7, y, fz, 0.8, 2.6, 0.9, 'bronze');          // legs, apart
  b.box(fx + 0.7, y, fz, 0.8, 2.6, 0.9, 'bronze');
  b.box(fx, y + 2.4, fz - 0.4, 2.2, 1.2, 1.6, 'bronze');     // hips
  b.box(fx, y + 3.0, fz - 1.6, 1.9, 1.2, 2.4, 'bronze');     // torso bent forward
  b.box(fx, y + 1.6, fz - 2.8, 1.0, 1.4, 1.0, 'bronze');     // head, low
  acc.flush();
}
