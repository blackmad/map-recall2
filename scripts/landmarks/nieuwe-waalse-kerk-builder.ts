import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {archBand, archSlab, getSink, letters, poly, ringFrame, ringSlab, setSink, slab, type Frame} from './nearbar-kit';
import {tube} from './wallen-more-kit';
import {archOutline, cutShellOpenings} from './shell-openings';
import source from './nieuwe-waalse-kerk-footprints.json';

/**
 * NIEUWE WAALSE KERK, Keizersgracht 676 (BAG pand 0363100012179330, rijksmonument 518336, A.N. Godefroy 1854-1856; feedback
 * 4c23ea86 "too plain"): the game drew the pand as a plain red-brick gable with three dark arched windows. The 2021 and 2020
 * panoramas show a pale sandstone-coloured Romanesque-revival front of three bays: a rusticated ground storey with three doors
 * (the central double door under the incised word KERK, two wall lanterns), a sill course, a tall central round-arched window
 * with a diamond lattice, a mullion and an oculus in its head, between engaged colonnettes; two lower arched lattice windows in
 * the side bays with paired small arched lights above them over a dentil course; a panelled frieze and cornice, a dwarf arcade
 * of small arched openings under the low raking cornices of the side bays, the raised central gable with its own arched window,
 * and pinnacled corner piers.
 *
 * Read from the rectified Gemeente Amsterdam panorama TMX7316010203-001975_pano_0000_000068 (2021-01-22, 50 px/m; t = px / 50
 * from the viewer's left = the east end, height = (920 - px) / 50 over the pavement) with TMX7316010203-001900_pano_0005_000127
 * (2020) for the ground storey and the lattice. The roof line (corners 15.5 m, side-bay heads 17.4 m at t 3.8 / 11.2, central
 * gable 19.5 -> 21.5 m) is the 3DBAG shell's. Per item in nieuwe-waalse-kerk-inventory.json.
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
/** Facade ring edge 1: (10.11, -15.51) -> (-4.5, -18.86), the Keizersgracht front, 15.0 m, faces 13 deg; t = 0 at the east end. */
const FRONT = 1;
const LEN = 15;
/** Ground storey / sill course / dentil course / frieze / cornice heights over the pavement. */
const SILL = 5.3, DENTIL = 10.0, FRIEZE = 12.4, CORNICE = 13.4;
/**
 * The arched lattice windows (t, sill, width, height to the crown, stone ring) stand in openings cut through the shell (lane
 * stickers 2026-12-17, check:window-stickers): the stone ring and sill run back to REVEAL behind the wall face and line the
 * reveal; the glass, lattice, mullion and oculus stand at its back, the glass front GLASS behind the face.
 */
const LATTICE: [number, number, number, number, number][] = [[7.7, 5.55, 2.5, 5.65, 0.28], [2.33, 5.45, 1.26, 3.0, 0.2], [13.13, 5.45, 1.26, 3.0, 0.2], [7.7, 14.8, 1.2, 2.8, 0.18]];
const REVEAL = 0.22, GLASS = 0.14;
/** The paired small lights over the side windows' dentil course: t offsets from the bay centre, their sill (the shared sill's top). */
const PAIRS = [2.33, 13.13].flatMap(t => [t - 0.27, t + 0.27]), PAIR_SILL = 10.32;

export function buildNieuweWaalseKerk(_w: number, _d: number, b: BuildingTools) {
  const {f} = ringFrame(src.facadeRing, FRONT);
  // each opening is cut 2 cm wider than the light (and 2 cm below its sill), so the shell's edge lies inside the stone ring
  // and the sill that line it
  const holes = [...LATTICE.map(([t, y, w, h]) => archOutline(t, y - 0.02, w + 0.04, h + 0.04, 10)),
    ...PAIRS.map(t => archOutline(t, PAIR_SILL - 0.02, 0.3, 1.19, 6))];
  addShell(b, {...src, surfaces: cutShellOpenings(src.surfaces, f, holes)} as never, {wall: 'brick', roof: 'slate'});
  const sink0 = getSink();
  setSink(0.06, true);
  groundStorey(b, f);
  mainStorey(b, f);
  crown(b, f);
  setSink(sink0);
}

/** Diagonal lattice bars (both directions, `step` apart) clipped to the rectangle t0..t1 x y0..y1; 4 cm deep, so their fronts stand clear of the glass front (3 cm read as a z-fight once set in). */
function lattice(b: BuildingTools, f: Frame, t0: number, t1: number, y0: number, y1: number, step: number, out: number) {
  const clip = (a: [number, number], d: [number, number]): [number, number][] | null => {
    let lo = -1e9, hi = 1e9;
    for (const [p, v, mn, mx] of [[a[0], d[0], t0, t1], [a[1], d[1], y0, y1]] as const) {
      if (Math.abs(v) < 1e-9) { if (p < mn || p > mx) return null; continue; }
      const u0 = (mn - p) / v, u1 = (mx - p) / v;
      lo = Math.max(lo, Math.min(u0, u1)); hi = Math.min(hi, Math.max(u0, u1));
    }
    return hi - lo > 0.05 ? [[a[0] + d[0] * lo, a[1] + d[1] * lo], [a[0] + d[0] * hi, a[1] + d[1] * hi]] : null;
  };
  const span = (t1 - t0) + (y1 - y0);
  const tc = (t0 + t1) / 2;
  for (let k = -Math.ceil(span / step); k <= Math.ceil(span / step); k++) {
    for (const dir of [1, -1]) {
      const seg = clip([tc + k * step, y0], [dir, 1]);
      if (seg) tube(b, f, seg, 0.035, 0.04, 'bronze', out);
    }
  }
}

/** An arched lattice window: stone arch ring, dark glass, diamond lattice below the springing, a sill. */
function latticeWindow(b: BuildingTools, f: Frame, t: number, y: number, w: number, h: number, ring = 0.2) {
  const s0 = getSink();
  setSink(0);
  // stone ring and sill from the back of the reveal (fronts 0.1 and 0.16 m proud, as drawn on the wall before)
  archBand(b, f, t, y, w + 2 * ring, h + ring, ring, 0.1 + REVEAL, 'concrete', -REVEAL, 10);
  slab(b, f, t, y - 0.12, w + 0.5, 0.12, 0.16 + REVEAL, 'concrete', -REVEAL);
  archSlab(b, f, t, y, w, h, 0.02, 'glass', -GLASS - 0.02, 10);
  lattice(b, f, t - w / 2 + 0.04, t + w / 2 - 0.04, y + 0.05, y + h - w / 2, 0.42, -GLASS);
  // the head: a frame band along the arch and one cross bar at the springing
  slab(b, f, t, y + h - w / 2, w, 0.05, 0.04, 'bronze', -GLASS);
  setSink(s0, true);
}

/**
 * Ground storey 0-5.3 m: rustication joints every 0.45 m (the 2020 view: horizontal channels only), the three doors in stone
 * surrounds (side doors t 1.7-2.96 and 12.5-13.76 to 2.7 m; the central double door t 6.75-8.65 to 3.16 m with its lozenge-
 * glazed upper panels), the band at 4.4 m, the incised KERK (t 7.0-8.6, 3.6-4.15 m), two wall lanterns, and the sill course.
 */
function groundStorey(b: BuildingTools, f: Frame) {
  const doors = [[2.33, 1.26, 2.7], [13.13, 1.26, 2.7], [7.7, 1.9, 3.16]] as const;
  // joints and plinth run between the door surrounds (never through them) and stop 5 cm short of the party walls
  for (let y = 0.45; y < 4.3; y += 0.45) {
    const cut = doors.filter(([, , h]) => y < h + 0.3).map(([t, w]) => [t - w / 2 - 0.3, t + w / 2 + 0.3] as [number, number]);
    run(b, f, y, 0.04, 0.06, 'greyBrick', cut);
  }
  run(b, f, 0, 0.4, 0.1, 'concrete', doors.map(([t, w]) => [t - w / 2 - 0.3, t + w / 2 + 0.3] as [number, number]));
  for (const [t, w, h] of doors) {
    // surround and door leaves
    slab(b, f, t - w / 2 - 0.15, 0, 0.3, h + 0.3, 0.14, 'concrete');
    slab(b, f, t + w / 2 + 0.15, 0, 0.3, h + 0.3, 0.14, 'concrete');
    slab(b, f, t, h, w + 0.6, 0.3, 0.14, 'concrete');
    const s0 = getSink();
    setSink(0);
    slab(b, f, t, 0, w, h, 0.04, 'dark', 0.04);
    const leaves = w > 1.5 ? [t - w / 4, t + w / 4] : [t];
    for (const u of leaves) {
      slab(b, f, u, 0.25, w / leaves.length - 0.24, 0.8, 0.05, 'dark', 0.08);
      slab(b, f, u, 1.3, w / leaves.length - 0.24, h - 1.65, 0.05, w > 1.5 ? 'bronze' : 'dark', 0.08);
    }
    setSink(s0, true);
  }
  run(b, f, 4.4, 0.16, 0.16, 'concrete');
  letters(b, f, 'KERK', 7.8, 3.62, 0.04, 0.075, 0.03, 'bronze');
  for (const [t, y] of [[5.56, 3.0], [10.4, 2.4]] as const) lantern(b, f, t, y);
  run(b, f, SILL, 0.18, 0.2, 'concrete');
}

/** A horizontal course across the front at y, `h` high and `d` deep, 5 cm short of each end, broken at the `cut` intervals. */
function run(b: BuildingTools, f: Frame, y: number, h: number, d: number, colour: 'greyBrick' | 'concrete', cut: [number, number][] = []) {
  let a = 0.05;
  for (const [c0, c1] of [...cut].sort((p, q) => p[0] - q[0]).concat([[LEN - 0.05, LEN]])) {
    if (c0 - a > 0.05) slab(b, f, (a + c0) / 2, y, c0 - a, h, d, colour);
    a = Math.max(a, c1);
  }
}

/** A wall lantern: bracket arm out of the wall and a four-sided dark lamp. */
function lantern(b: BuildingTools, f: Frame, t: number, y: number) {
  slab(b, f, t, y + 0.6, 0.06, 0.06, 0.45, 'bronze');
  slab(b, f, t, y + 0.15, 0.08, 0.5, 0.06, 'bronze');
  slab(b, f, t, y + 0.2, 0.3, 0.42, 0.3, 'bronze', 0.3);
  poly(b, f, t, y + 0.62, [[-0.2, 0], [0.2, 0], [0, 0.2]], 0.36, 'bronze', 0.27);
}

/**
 * The main storey 5.3-13.4 m: pilaster strips at the corners and bay boundaries; the central window (t 6.45-8.95, sill 5.5,
 * crown 11.2 m) with its colonnettes, mullion and oculus; the side lattice windows (t 1.7-2.96 / 12.5-13.76, 5.4-8.4 m); the
 * dentil course at 10.0 m and the paired lights over it (10.3-11.5 m) in the side bays.
 */
function mainStorey(b: BuildingTools, f: Frame) {
  for (const t of [0.35, 3.8, 11.2, 14.65]) slab(b, f, t, SILL + 0.18, 0.6, CORNICE - SILL - 0.18, 0.1, 'concrete');
  // central window and its colonnettes
  latticeWindow(b, f, ...LATTICE[0]);
  for (const s of [-1, 1]) {
    slab(b, f, 7.7 + s * 1.62, 5.55, 0.22, 4.4, 0.18, 'concrete');
    slab(b, f, 7.7 + s * 1.62, 9.95, 0.34, 0.22, 0.24, 'concrete');
  }
  const s0 = getSink();
  setSink(0);
  slab(b, f, 7.7, 5.6, 0.07, 4.35, 0.04, 'bronze', -GLASS);
  ringSlab(b, f, 7.7, 10.15, 0.3, 0.38, 0.04, 'bronze', -GLASS, 16);
  setSink(s0, true);
  for (const [k, t] of [[1, 2.33], [2, 13.13]] as const) {
    latticeWindow(b, f, ...LATTICE[k]);
    // dentil course of the side bay
    slab(b, f, t, DENTIL - 0.1, 3.0, 0.12, 0.14, 'concrete');
    for (let u = t - 1.4; u <= t + 1.41; u += 0.2) slab(b, f, u, DENTIL - 0.22, 0.1, 0.12, 0.12, 'concrete');
    // paired small arched lights over a shared sill, set in like the big ones: ring and sill from the back of the reveal, the
    // glass filling the ring's inner outline at its back
    const s1 = getSink();
    setSink(0);
    for (const s of [-1, 1]) {
      archBand(b, f, t + s * 0.27, 10.3, 0.42, 1.25, 0.08, 0.08 + REVEAL, 'concrete', -REVEAL, 6);
      archSlab(b, f, t + s * 0.27, PAIR_SILL, 0.26, 1.15, 0.02, 'glass', -GLASS - 0.02, 6);
    }
    slab(b, f, t, 10.22, 1.05, 0.1, 0.14 + REVEAL, 'concrete', -REVEAL);
    setSink(s1, true);
  }
  // the panelled frieze 12.4-13.0 m: a band with sunk panels (light frames, darker ground)
  run(b, f, FRIEZE, 0.6, 0.06, 'greyBrick');
  for (let u = 0.35; u < LEN; u += 0.7) slab(b, f, u, FRIEZE + 0.08, 0.5, 0.44, 0.04, 'concrete', 0.06);
  run(b, f, CORNICE - 0.4, 0.4, 0.28, 'concrete');
}

/**
 * The crown above 13.4 m: a dwarf arcade of seven small arched openings in each side bay (t 0.8-3.4, 11.6-14.2; 13.6-14.6 m),
 * the low raking cornices of the side bays (corner 15.5 -> 17.4 m at t 3.8 / 11.2, from the 3DBAG wall tops), the raking
 * cornices of the central gable (19.5 -> 21.5 m), the gable's round-arched window (t 7.1-8.3, 14.8-17.6 m) and the pinnacled
 * corner piers (to 17.3 m, caps to 17.8 m).
 */
function crown(b: BuildingTools, f: Frame) {
  for (const [a, c] of [[0.8, 3.4], [11.6, 14.2]] as const) {
    const n = 7, w = (c - a) / n;
    slab(b, f, (a + c) / 2, 13.45, c - a + 0.2, 0.12, 0.14, 'concrete');
    for (let i = 0; i < n; i++) {
      const t = a + w * (i + 0.5);
      archSlab(b, f, t, 13.6, w * 0.6, 1.0, 0.03, 'frame', 0.03, 4);
      slab(b, f, t + w / 2, 13.57, 0.08, 0.75, 0.1, 'concrete');
    }
  }
  // raking cornices: wall-top lines from the 3DBAG front
  const s0 = getSink();
  setSink(0);
  tube(b, f, [[0, 15.45], [3.8, 17.45]], 0.3, 0.22, 'concrete', 0);
  tube(b, f, [[11.2, 17.4], [15, 15.4]], 0.3, 0.22, 'concrete', 0);
  tube(b, f, [[3.8, 19.5], [7.5, 21.35], [11.2, 19.45]], 0.3, 0.22, 'concrete', 0);
  setSink(s0, true);
  slab(b, f, 7.5, 13.45, 7.4, 0.12, 0.14, 'concrete');
  latticeWindow(b, f, ...LATTICE[3]);
  // corner piers with pinnacles
  for (const t of [0.4, 14.6]) {
    slab(b, f, t, 13.4, 0.7, 3.9, 0.25, 'concrete');
    slab(b, f, t, 17.3, 0.86, 0.12, 0.36, 'concrete');
    poly(b, f, t, 17.42, [[-0.36, 0], [0.36, 0], [0, 0.5]], 0.3, 'concrete', 0.03);
  }
}
