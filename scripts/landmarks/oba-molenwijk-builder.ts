import type {BuildingTools} from './cultural-builders';
import {Acc} from './tier-kit';
import {bar, buildBlocks, quad, rect, type Block, type Face, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * OBA Molenwijk (Molenwijk 21, Amsterdam Noord), BAG pand 0363100012098534. Native east/south metres from the anchor
 * (oba-molenwijk-footprints.json), y above the 3DBAG ground. Dressed from the rectified panoramas in
 * scripts/landmarks/oba-molenwijk-inventory.json:
 *
 *  - w01-358 (2025, car park side): the 19.7 m main hall, pale beige brick to 2.55 m under a 1.9 m band of dark charcoal
 *    standing-seam cladding to the 4.45 m roof; four 2 m multi-pane white-framed windows (three lights, a transom at
 *    two thirds), the east one running to the ground as the glazed entrance; a map board between the first two. To its
 *    west the 3.45 m brick wing, a white rendered pier at the junction, a grey steel door, a small window at the end.
 *  - w04-268 / w06-268 (2020, park side): the low wings' system, a band of dark-brown recessed panels alternating with
 *    dark-framed windows between 0.9 and 2.4 m, a thin pale coping.
 *  - w02-88 (2024, through trees): the hall's dark band continues on the east; two of four multi-pane windows visible.
 *  - behind the hall/wing junction a glazed pitched roof lantern rises to 6.3 m (seen over the roof in w01-358; 3DBAG part
 *    x -5.3..-1.8, z 3.7..7.4).
 * The south faces (w03-178 hidden by a van, w05-179 no panorama) are inferred: the wings' panel-and-window band.
 */
const HALL_TOP = 4.45, BAND = 2.55, WING_TOP = 3.45;
const P = (pts: [number, number][]): PlanPoint[] => pts as PlanPoint[];

const HALL_RING = P([[13.86, -12.96], [-5.40, -12.32], [-5.27, 3.75], [-1.80, 3.75], [-1.80, 7.21], [14.96, 6.54], [14.32, -12.57]]);
const BLOCKS: Block[] = [
  {id: 'hall', ring: HALL_RING, base: 0, top: BAND, roof: false},
  {id: 'band', ring: HALL_RING, base: BAND, top: HALL_TOP},
  {id: 'west', ring: P([[-5.40, -12.32], [-12.67, -12.07], [-12.15, 4.12], [-5.24, 3.88]]), base: 0, top: WING_TOP},
  {id: 'south', ring: P([[-1.80, 7.21], [-1.22, 7.29], [-1.06, 12.15], [15.13, 11.62], [14.96, 6.54]]), base: 0, top: WING_TOP},
  {id: 'lantern', ring: P([[-5.27, 3.75], [-1.80, 3.75], [-1.80, 7.30], [-4.76, 7.40]]), base: 0, top: HALL_TOP, roof: false},
];

/** Compass bearing of a face's outward normal (x east, z south). */
const bearing = (f: Face) => (Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI + 360) % 360;
const facing = (f: Face, b: number) => Math.abs(((bearing(f) - b + 540) % 360) - 180) < 25;

const WIN = {back: 'glass' as const, rev: 'white' as const};
/** Hall window: 2 m wide, sill 0.45, head 2.4 (w01-358 at 50 px/m). */
const hallWin = (t: number, y0 = 0.45): Op => ({t0: t, t1: t + 2.0, y0, y1: 2.4, depth: 0.18, ...WIN});

/** White frames inside a hall window: three lights, a transom at two thirds; a door leaf pair where it reaches the ground. */
function hallFrames(acc: Acc, f: Face, ops: Op[]) {
  for (const o of ops) {
    if (o.back !== 'glass' || o.rev !== 'white') continue;
    const w = o.t1 - o.t0, o0 = -o.depth + 0.03, o1 = -o.depth + 0.09, m = 0.04;
    for (let k = 1; k < 3; k++) bar(acc, 'white', f, o.t0 + w * k / 3 - m, o.t0 + w * k / 3 + m, o.y0, o.y1, o0, o1, {top: false, bottom: false});
    const ty = o.y0 < 0.1 ? 2.05 : o.y0 + (o.y1 - o.y0) * 0.66;
    bar(acc, 'white', f, o.t0, o.t1, ty - m, ty + m, o0, o1);
    if (o.y0 < 0.1) bar(acc, 'white', f, o.t0, o.t1, 0.95 - m, 0.95 + m, o0, o1);   // door rail
    bar(acc, 'concrete', f, o.t0 - 0.06, o.t1 + 0.06, Math.max(0, o.y0 - 0.06), Math.max(0.02, o.y0), -0.02, 0.07);  // sill / threshold
  }
}

/** Wing band (w04-268): dark-brown recessed panels alternating with dark-framed windows, 0.9..2.4 m. */
function wingBand(L: number): Op[] {
  const ops: Op[] = [];
  // w04-268: the band starts 4 m from the viewer's left end and stops 1.5 m short of the right
  const m = L > 8 ? 4.0 : 0.6, span = L - m - (L > 8 ? 1.5 : 0.6);
  if (span < 1.2) return ops;
  const n = Math.max(1, Math.round(span / 1.6));
  const w = span / n;
  for (let i = 0; i < n; i++) {
    const t0 = m + i * w, win = i % 2 === 1 || n === 1;
    ops.push(win
      ? {t0: t0 + 0.04, t1: t0 + w - 0.04, y0: 0.95, y1: 2.35, depth: 0.16, back: 'glass', rev: 'dark'}
      : {t0, t1: t0 + w, y0: 0.9, y1: 2.4, depth: 0.05, back: 'bronze', rev: 'bronze'});
  }
  return ops;
}
function wingFrames(acc: Acc, f: Face, ops: Op[]) {
  for (const o of ops) {
    if (o.back !== 'glass') continue;
    const w = o.t1 - o.t0, o0 = -o.depth + 0.03, o1 = -o.depth + 0.08, m = 0.035;
    const n = Math.max(1, Math.round(w / 0.7));
    for (let k = 1; k < n; k++) bar(acc, 'dark', f, o.t0 + w * k / n - m, o.t0 + w * k / n + m, o.y0, o.y1, o0, o1, {top: false, bottom: false});
    bar(acc, 'dark', f, o.t0, o.t1, o.y1 - 0.35 - m, o.y1 - 0.35 + m, o0, o1);
  }
}
/** Thin pale metal coping on a wing top. */
const coping = (acc: Acc, f: Face, top: number, c: 'white' | 'dark' = 'white') => bar(acc, c, f, -0.06, f.L + 0.06, top - 0.18, top + 0.06, 0, 0.08);

/** Standing seams on the dark hall band: thin proud ribs every 0.55 m. */
function seams(acc: Acc, f: Face) {
  const n = Math.max(1, Math.round(f.L / 0.55));
  for (let k = 1; k < n; k++) { const t = f.L * k / n; bar(acc, 'slate', f, t - 0.025, t + 0.025, BAND + 0.04, HALL_TOP - 0.04, 0, 0.04, {top: false, bottom: false}); }
  bar(acc, 'slate', f, -0.04, f.L + 0.04, HALL_TOP - 0.14, HALL_TOP + 0.06, 0, 0.09);   // top coping
  bar(acc, 'concrete', f, 0, f.L, BAND - 0.05, BAND + 0.02, 0, 0.06, {top: true, bottom: true});   // drip at the brick head
}

/** Glazed pitched lantern on the junction block: ridge north-south at 6.3 m, glass slopes and gable ends on frames. */
function lantern(acc: Acc) {
  const x0 = -5.27, x1 = -1.80, z0 = 3.75, z1 = 7.35, y0 = HALL_TOP, yr = 6.3, xr = (x0 + x1) / 2;
  // slopes (outward: up-west and up-east)
  quad(acc, 'canopyGlass', [xr, yr, z1], [xr, yr, z0], [x0, y0, z0], [x0, y0, z1]);
  quad(acc, 'canopyGlass', [xr, yr, z0], [xr, yr, z1], [x1, y0, z1], [x1, y0, z0]);
  acc.tri('canopyGlass', [x0, y0, z0], [xr, yr, z0], [x1, y0, z0]);   // north gable
  acc.tri('canopyGlass', [x1, y0, z1], [xr, yr, z1], [x0, y0, z1]);   // south gable
  // rafters and ridge as thin dark boxes
  const beam = (a: number[], b: number[], w = 0.06) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
    const u = [dx / L, dy / L, dz / L];
    let s = [u[1] * 0 - u[2] * 1, u[2] * 0 - u[0] * 0, u[0] * 1 - u[1] * 0];
    let sl = Math.hypot(...s); if (sl < 1e-6) { s = [1, 0, 0]; sl = 1; }
    s = s.map(v => v / sl * w);
    const v = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]].map(q => q / w * w);
    const c = (p: number[], i: number, j: number) => [p[0] + s[0] * i + v[0] * j, p[1] + s[1] * i + v[1] * j, p[2] + s[2] * i + v[2] * j];
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (let k = 0; k < 4; k++) {
      const [i0, j0] = ring[k], [i1, j1] = ring[(k + 1) % 4];
      const q = [c(a, i0, j0), c(b, i0, j0), c(b, i1, j1), c(a, i1, j1)];
      // wind so the face normal points away from the beam axis
      const e1 = q[1].map((x, i) => x - q[0][i]), e2 = q[2].map((x, i) => x - q[0][i]);
      const nrm = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const mid = q[0].map((x, i) => (x + q[2][i]) / 2 - (a[i] + b[i]) / 2);
      if (nrm[0] * mid[0] + nrm[1] * mid[1] + nrm[2] * mid[2] > 0) quad(acc, 'slate', q[0], q[1], q[2], q[3]);
      else quad(acc, 'slate', q[3], q[2], q[1], q[0]);
    }
  };
  beam([xr, yr, z0 - 0.05], [xr, yr, z1 + 0.05], 0.08);
  for (let k = 0; k <= 5; k++) {
    const z = z0 + (z1 - z0) * k / 5;
    beam([x0, y0, z], [xr, yr, z]); beam([x1, y0, z], [xr, yr, z]);
  }
  beam([x0, y0, z0], [x0, y0, z1]); beam([x1, y0, z0], [x1, y0, z1]);
}

export function buildObaMolenwijk(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  buildBlocks(b, acc, BLOCKS, (bl, f) => {
    if (bl.id === 'band') return {wall: 'slate', ops: [], extra: (a, ff) => seams(a, ff)};
    if (bl.id === 'hall') {
      if (facing(f, 358)) {
        // t from the east end (viewer's left): the entrance bay, then three windows at 4.7 m pitch; the map board
        const ops = [hallWin(1.6, 0.02), hallWin(6.1), hallWin(10.9), hallWin(15.6)];
        return {wall: 'stone', ops, extra: (a, ff, k) => {
          hallFrames(a, ff, k);
          bar(a, 'white', ff, 4.1, 6.0, 0.9, 2.0, 0, 0.04);   // information / map board on posts
          bar(a, 'blue', ff, 4.18, 5.92, 0.98, 1.92, 0.04, 0.13, {top: false, bottom: false});
          bar(a, 'white', ff, 2.1, 3.1, 2.42, 2.48, 0, 0.35);   // slim entrance canopy lip
        }};
      }
      if (facing(f, 88)) return {wall: 'stone', ops: [hallWin(1.8), hallWin(6.4), hallWin(11.0), hallWin(15.6)].filter(o => o.t1 < f.L - 0.5), extra: hallFrames};
      return {wall: 'stone', ops: []};
    }
    if (bl.id === 'west' || bl.id === 'south') {
      if (bl.id === 'west' && facing(f, 358)) {
        // w01-358 right: white rendered pier at the junction, grey steel door, a small end window
        const ops: Op[] = [
          {t0: 1.9, t1: 2.9, y0: 0.02, y1: 2.15, depth: 0.12, back: 'concrete', rev: 'white'},
          {t0: f.L - 1.1, t1: f.L - 0.35, y0: 0.95, y1: 2.15, depth: 0.16, back: 'glass', rev: 'dark'},
        ];
        return {wall: 'stone', ops, extra: (a, ff, k) => {
          bar(a, 'white', ff, 0, 0.9, 0, WING_TOP + 0.05, 0, 0.12);
          bar(a, 'white', ff, 3.3, 3.75, 2.25, 2.55, 0, 0.03);   // name plate
          wingFrames(a, ff, k); coping(a, ff, WING_TOP);
        }};
      }
      return {wall: 'stone', ops: wingBand(f.L), extra: (a, ff, k) => { wingFrames(a, ff, k); coping(a, ff, WING_TOP); }};
    }
    // lantern block: the small exposed west nook gets one window
    return {wall: 'stone', ops: f.L > 2 ? [{t0: f.L / 2 - 0.6, t1: f.L / 2 + 0.6, y0: 0.95, y1: 2.35, depth: 0.16, back: 'glass', rev: 'dark'}] : [],
      extra: (a, ff, k) => wingFrames(a, ff, k)};
  }, 'concrete', 'stone');
  lantern(acc);
  // roof plant: two extract hoods on the hall roof
  for (const [x, z] of [[4.0, -4.0], [9.5, 0.5]]) {
    b.box(x, HALL_TOP, z, 1.2, 0.7, 0.9, 'concrete', 0);
    b.box(x, HALL_TOP + 0.7, z, 1.4, 0.08, 1.1, 'dark', 0);
  }
  acc.flush();
}
