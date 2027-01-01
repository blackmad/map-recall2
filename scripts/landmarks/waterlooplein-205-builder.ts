import type {BuildingTools} from './cultural-builders';
import {fromRD, pierced, row, volume} from './flat-block-kit';
import {Front, opening, type P2} from './masonry-front-kit';
import source from './waterlooplein-205-footprints.json';

/**
 * Waterlooplein 205-207 (1969), the community house against the Mozes en Aäronkerk: a dark brown brick block that runs from the
 * Waterlooplein through to the Jodenbreestraat. Its fronts are bands of tall windows of uneven width between narrow brick piers. Both are
 * measured on panoramas laid flat on the wall; the Jodenbreestraat lies 1.6 m higher, so every height below is above the Waterlooplein.
 * Heights of the blocks between the fronts come from the national height scan; the walls on the courts are on no photo and stay plain.
 */
const C = {brick: 'brick', frame: 'frame', roof: 'slate', lintel: 'stone', dark: 'dark', steel: 'concrete', door: 'green'} as const;
const T1 = 14.2, UP = 1.62;

export function buildWaterlooplein205(_w: number, _d: number, b: BuildingTools) {
  const p = fromRD(source.anchorRD), ring = (...q: [number, number][]): P2[] => q.map(v => p(...v));
  const south = ring([122011.14, 486819.88], [122017.64, 486815.38], [122022.7, 486822.8], [122024.5, 486823.3], [122024.8, 486824.4], [122022.4, 486826.6], [122016.9, 486828.4]);
  const north = ring([122040.1, 486852.1], [122030.6, 486858.6], [122024.9, 486850.2], [122034.4, 486843.7]);
  volume(b, {ring: south, y1: T1, wall: C.brick, roof: C.roof, skip: [0], from: {5: 5.4}});
  volume(b, {ring: north, y1: T1, wall: C.brick, roof: C.roof, skip: [0], from: {2: 8.1}});
  volume(b, {ring: ring([122016.9, 486828.4], [122022.4, 486826.6], [122025, 486830.5], [122028.9, 486827.9], [122042.1, 486847], [122037.7, 486848.6], [122034.4, 486843.7], [122024.9, 486850.2], [122019.5, 486842.2], [122024.1, 486839.1]), y1: 8.1, wall: C.brick, roof: C.roof, skip: [0, 6]});
  volume(b, {ring: ring([122020.3, 486833.4], [122026, 486829.9], [122030, 486835.8], [122024.3, 486839]), y0: 8.1, y1: 11.1, wall: C.brick, roof: C.roof});

  // ---- Waterlooplein
  const f = new Front(b, south[0], south[1]), light = {frame: C.frame, bar: 0.055, depth: 0.2};
  const door = opening(2.77, 3.83, 0.05, 4.05);
  pierced(f, T1, C.brick, [
    {holes: row(11.78, 13.4, [[0.45, 1.16], [1.5, 1.86], [2.14, 3.14], [3.44, 3.77], [4.27, 4.67], [4.92, 5.53], [5.93, 6.23], [6.56, 7.61]]), g: light},
    {holes: row(8.86, 10.5, [[0.45, 0.8], [1.18, 1.86], [2.16, 2.51], [2.81, 3.77], [4.25, 4.92], [5.25, 6.2], [6.56, 6.88], [7.24, 7.56]]), g: light},
    {holes: row(5.95, 7.62, [[0.45, 1.16], [1.48, 2.51], [2.81, 3.14], [3.44, 3.77], [4.25, 5.25], [5.58, 5.9], [6.2, 6.93], [7.21, 7.54]]), g: light},
    {holes: row(1.25, 4.05, [[0.5, 0.83], [1.16, 1.86], [2.16, 2.46]]), g: light},
    {holes: row(2.2, 4.05, [[4.25, 4.6], [4.92, 5.58], [5.93, 6.2], [6.56, 7.54]]), g: light},
  ], [door]);
  f.glaze(door, {...light, lights: 1, transoms: [2.42]});
  f.box(3.2, 3.24, 0.95, 1.25, -0.14, -0.08, C.steel);
  for (const [a, z] of [[0.4, 3.9], [4.2, 7.6]]) f.band(a, z, 4.06, 4.17, 0.05, C.lintel);
  f.band(0, f.len, T1 - 0.1, T1 + 0.03, 0.05, C.lintel);

  // ---- Jodenbreestraat, over an entrance porch one storey high
  const n = new Front(b, north[0], north[1]), y = (v: number) => v + UP, porch = opening(0.25, 3.27, y(2.05), y(5.15)), gate = opening(0.35, 1.3, UP, y(2.05));
  pierced(n, T1, C.brick, [
    {holes: row(y(10.2), y(11.85), [[0.12, 0.62], [0.95, 1.33], [1.72, 2.62], [2.9, 3.25], [3.72, 4.26], [4.67, 5.65], [5.96, 6.3], [6.62, 6.95], [7.42, 8.42], [8.66, 9], [9.33, 10], [10.3, 10.63]]), g: light},
    {holes: row(y(7.35), y(9), [[0.12, 0.38], [0.68, 1.33], [1.68, 1.96], [2.3, 3.27], [3.74, 4.32], [4.67, 5], [5.33, 6.3], [6.6, 6.93], [7.4, 7.74], [8.06, 9.02], [9.35, 9.67], [10, 10.63]]), g: light},
    {holes: row(y(3.72), y(5.02), [[3.7, 4.35], [4.67, 5.63], [5.98, 6.28], [6.6, 6.96], [7.4, 8.04], [8.37, 8.7], [9.02, 9.97], [10.28, 10.6]]), g: light},
    {holes: row(y(0.8), y(1.75), [[3.7, 4.35], [4.67, 4.97], [5.33, 6.28], [6.6, 6.93], [7.4, 8.04], [8.37, 8.67], [9, 9.35], [9.67, 10.63]]), g: light},
  ], [porch, gate], 0);
  // the porch: a deep dark recess behind a rail, the gate below it
  n.blind(porch, C.brick, 1.6); n.rim([[0.25, y(2.05)], [3.27, y(2.05)], [3.27, y(5.15)], [0.25, y(5.15)]], -1.6, -0.24, C.brick, true);
  n.box(1.6, 2.7, y(2.05), y(4.3), -1.6, -1.52, C.dark); n.box(0.25, 3.27, y(2.9), y(2.95), -0.2, -0.15, C.steel);
  for (let t = 0.4; t < 3.2; t += 0.28) n.box(t, t + 0.03, y(2.05), y(2.9), -0.19, -0.16, C.steel);
  n.blind(gate, C.door, 0.2);
  // louvred vents beside the kitchens
  for (const [t0, t1] of [[7.36, 8.1], [8.3, 8.72]]) for (const [y0, y1] of [[5.1, 6.2], [1.98, 2.62]]) {
    n.box(t0, t1, y(y0), y(y1), 0, 0.05, C.dark); for (let v = y0 + 0.08; v < y1 - 0.05; v += 0.14) n.box(t0 + 0.04, t1 - 0.04, y(v), y(v + 0.05), 0.05, 0.1, C.steel);
  }
  // steel air box over the parapet, narrowing below
  n.box(3.35, 4.3, y(12), y(12.95), -0.4, 0.45, C.steel); n.box(3.55, 4.1, y(11.95), y(12), 0, 0.3, C.steel);
  n.band(0, n.len, T1 - 0.1, T1 + 0.03, 0.05, C.lintel);
}
