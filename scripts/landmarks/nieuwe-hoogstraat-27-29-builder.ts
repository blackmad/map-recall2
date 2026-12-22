import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {front, windowKinds} from './canal-monument-row-kit';
import {corniceRun, type V2} from './canal-gables';
import {archBand, at, dormer, entablature, quayRow, raiseRow, ribbon, shopBay, type RowSource} from './quay-row-kit';
import source from './nieuwe-hoogstraat-27-29-footprints.json';

/**
 * Nieuwe Hoogstraat 27-29 (building coverage block F, 2026-12-22): one house of brown-red brick with white bands, beside the gate to an alley,
 * with a live shop on the street floor (David's yes of 22 December 2026). Measured on rectified municipal panoramas
 * (recording_2025-07-03_03-29-47, July 2025); parts that stand before the wall are brought back to their own distance. A white shop front of two
 * storeys of glass between thin columns, a triple window under a blocked arch between two brick niches, twin round arched windows under white
 * hoods, white quoins, a cornice on consoles and a loft dormer with a cornice of its own.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {brick: 'red', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);
const arc = (s: number, y: number, rx: number, ry: number, n = 10): V2[] => Array.from({length: n + 1}, (_, k): V2 => [s - rx * Math.cos(k * Math.PI / n), y + ry * Math.sin(k * Math.PI / n)]);

export function buildNieuweHoogstraat2729(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-5.276, 7.789], [-0.728, 9.844]), {L0, rings} = q;
  const H = q.house(rings[0], 0, L0.L), aM = 2.32, arches = [1.68, 2.96], cols = [0.98, 1.88, 2.72, 3.6];
  const f = front('n204', H.L, [[4.95, C.white], [99, C.brick]], [
    ...[[0.3, 0.92], [1.04, 1.82], [1.94, 2.66], [2.78, 3.54], [3.66, 4.42]].map(([x0, x1]) => at((x0 + x1) / 2, x1 - x0, [2.95, 4.52], SASHD(1, 2))), at(0.68, 0.72, [0.1, 2.25], DOORD(1.75)), at(1.58, 0.66, [0.1, 2.25], SASHD(1, 2)), shopBay(2.1, 4.45, [0.5, 2.35], [2.46, 2.78]),
    at(1.5, 0.68, [5.32, 7.0], SASHD(1, 2)), at(aM, 0.74, [5.32, 7.0], SASHD(1, 2)), at(3.14, 0.68, [5.32, 7.0], SASHD(1, 2)), ...arches.map(s => at(s, 1.02, [8.5, 10.15], SASHD(2, 1), {head: {spring: 9.64}}))], (t, F) => {
    // the shop front: thin columns from the pavement to its own cornice
    longBand(t, F, 0, F.len, 2.42, 2.84, 0.1, C.white); longBand(t, F, 0, F.len, 2.84, 2.93, 0.2, C.white); for (const s of [0.13, F.len - 0.2]) { slab(t, F.f, s, 0.02, 0.24, 4.7, 0.16, C.white, 0); slab(t, F.f, s, 0.02, 0.28, 0.5, 0.2, C.iron, 0); slab(t, F.f, s, 4.3, 0.3, 0.4, 0.26, C.white, 0); }
    for (const s of cols) { slab(t, F.f, s, 2.93, 0.09, 1.65, 0.12, C.white, 0); slab(t, F.f, s, 3.35, 0.13, 0.1, 0.16, C.white, 0); slab(t, F.f, s, 4.36, 0.2, 0.26, 0.2, C.white, 0); } longBand(t, F, 0, F.len, 4.6, 4.72, 0.18, C.white); corniceRun(t, F.f, 0, F.len, 4.72, 0.24, 0.4, C.hard);
    // the triple window under its blocked arch, a brick niche at each side
    slab(t, F.f, aM, 5.1, 2.6, 0.18, 0.16, C.white, 0); for (const s of [1.1, 1.9, 2.74, 3.54]) { slab(t, F.f, s, 5.3, 0.1, 1.72, 0.1, C.white, 0); slab(t, F.f, s, 6.82, 0.18, 0.24, 0.16, C.white, 0); } slab(t, F.f, aM, 7.04, 2.62, 0.16, 0.16, C.white, 0); archBand(t, F, aM, 7.26, 2.75, 0.24, C.brick, 0.32, 0.08); for (const [s, y] of [[0.98, 7.24], [1.62, 7.42], [3.02, 7.42], [3.66, 7.24]]) slab(t, F.f, s, y, 0.17, 0.3, 0.13, C.white, 0);
    for (const s of [0.52, F.len - 0.68]) { ribbon(t, F, arc(s, 6.72, 0.27, 0.3), 0.14, 0.12, C.white); slab(t, F.f, s, 7.02, 0.2, 0.24, 0.16, C.white, 0); poly(t, F.f, s, 5.72, [[-0.34, 0.16], [-0.2, 0.06], [0, -0.1], [0.2, 0.06], [0.34, 0.16], [0.34, 0.26], [-0.34, 0.26]], 0.12, C.white, 0); for (const sg of [-1, 1]) for (const y of [6.1, 6.62]) slab(t, F.f, s + sg * 0.27, y, 0.12, 0.13, 0.1, C.white, 0); }
    longBand(t, F, 0, F.len, 5.12, 5.24, 0.08, C.white); longBand(t, F, 0, F.len, 7.78, 7.9, 0.1, C.white); longBand(t, F, 0, F.len, 7.98, 8.12, 0.2, C.white); for (const s of [0.22, aM, F.len - 0.3]) { slab(t, F.f, s, 7.62, 0.26, 0.5, 0.26, C.white, 0); slab(t, F.f, s, 7.36, 0.16, 0.28, 0.2, C.white, 0); }
    // the twin arches
    slab(t, F.f, aM, 8.32, 2.6, 0.13, 0.15, C.white, 0); for (const s of arches) { ribbon(t, F, arc(s, 9.68, 0.62, 0.62), 0.2, 0.14, C.white); } slab(t, F.f, aM, 8.45, 0.16, 1.2, 0.12, C.white, 0); slab(t, F.f, aM, 9.45, 0.3, 0.24, 0.17, C.white, 0); for (const s of [1.03, 3.61]) for (const y of [8.75, 9.4]) slab(t, F.f, s, y, 0.18, 0.14, 0.09, C.white, 0);
    for (const y of [8.75, 9.4, 10.05, 10.62]) for (const [x0, x1] of [[0.02, 0.5], [F.len - 0.56, F.len - 0.02]]) longBand(t, F, x0, x1, y, y + 0.15, 0.08, C.white); for (const [x0, x1] of [[0.6, 0.86], [3.78, 4.3]]) longBand(t, F, x0, x1, 10.36, 10.48, 0.06, C.white);
    entablature(t, F, [10.92, 11.35, 11.85], C.white, {proj: 0.72}); for (const s of [0.22, 1.68, 2.96, F.len - 0.3]) { slab(t, F.f, s, 10.8, 0.24, 0.62, 0.3, C.white, 0); poly(t, F.f, s, 10.62, [[-0.1, 0.2], [0, 0], [0.1, 0.2]], 0.16, C.white, 0); }
    // the loft dormer with its consoles and cornice
    dormer(t, F, aM, 11.86, 1.35, 1.0, {trim: C.white, frame: C.dark, dark: C.dark}, {flat: true, lights: 2, out: -0.06}); for (const sg of [-1, 1]) slab(t, F.f, aM + sg * 0.76, 11.9, 0.16, 0.9, 0.2, C.white, -0.2); corniceRun(t, F.f, aM - 0.95, aM + 0.95, 13.02, 0.24, 0.4, C.white); drawHoistBeam(t, F, aM, 12.86, {c: C.white, reach: 1.3, out: 0.1});
  });
  raiseRow(b, raw, q, rings, {0: {depth: 9, eaves: 11.8, ridge: 13.6, run: 3}}, {walls: [C.brick], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron]}, [f], [L0]);
}
