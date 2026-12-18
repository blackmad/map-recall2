import type {BuildingTools} from './cultural-builders';
import {Acc} from './tier-kit';
import {raisedLettering} from './ornament-kit';
import {bar, buildBlocks, rect, type Block, type Face, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * OBA Banne in the glazed entrance pavilion of Banne Centrum (Bezaanjachtplein 249, Amsterdam Noord, 2013), BAG pand
 * 0363100012239467. Native east/south metres from the BAG ring vertex average (oba-banne-footprints.json), y above
 * the 3DBAG ground. From the rectified panoramas in scripts/landmarks/oba-banne-inventory.json:
 *
 *  - w01-127 (2025, the plaza front, 29.9 m at 50 px/m): a full-height curtain wall, 8.2 m, slender pale mullions at a
 *    1.2 m pitch and transoms at 2.6, 4.5 and 7.2 m; the entrance doors under a glass canopy 6-9 m from the south-west
 *    corner; "banne" with a red tick and "centrum" behind the glass over the entrance; the "erva" cafe sign high on the
 *    right; a dark grey panelled box closing the top of the last 4 m; a thin pale fascia and a roof-terrace railing.
 *  - w02-217 (2024 view): the south-west side is the same curtain wall, with a second entrance and canopy and the
 *    "banne" sign (the 2025 crop shows the brick Elmo's building set back behind it, not this wall).
 *  - roof: the two 3DBAG roof parts at 10.25 / 10.42 m: a grey plant box and a glazed stair / skylight hood (w01-127
 *    shows both over the parapet near the west corner).
 * The north-west (307) and north-east (37) walls stand inside the Banne Centrum mall (OSM w280657737, 9 m, wraps the
 * pavilion on those two sides; scripts/landmarks/oba-banne-spec.json partyWallBearings).
 */
const TOP = 8.2;
const N: PlanPoint = [3.213, -16.274], W: PlanPoint = [-14.711, 7.679], S: PlanPoint = [-3.215, 16.263], E: PlanPoint = [14.714, -7.667];
const BLOCKS: Block[] = [
  {id: 'pavilion', ring: [N, W, S, E], base: 0, top: TOP},
  {id: 'plant', ring: [[-8.732, -0.312], [-6.014, 1.494], [-5.276, -1.675], [-6.898, -2.763]], base: TOP, top: 10.25},
  {id: 'hood', ring: [[-11.682, 6.367], [-9.436, 4.184], [-11.103, 2.856], [-12.968, 5.349]], base: TOP, top: 10.42, roof: 'canopyGlass'},
];
const near = (p: PlanPoint, q: PlanPoint) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1;
/** Which pavilion wall a face is, and the viewer's-left corner each photo measures from. */
function wallOf(f: Face): {name: 'SE' | 'SW' | 'party'; left: PlanPoint} {
  const has = (p: PlanPoint, q: PlanPoint) => (near(f.a, p) && near(f.b, q)) || (near(f.a, q) && near(f.b, p));
  if (has(S, E)) return {name: 'SE', left: S};
  if (has(W, S)) return {name: 'SW', left: W};
  return {name: 'party', left: f.b};
}

/** Curtain-wall rows [sill, head] between the transoms (w01-127: 2.6, 4.5, 7.2 m). */
const ROWS: [number, number][] = [[0.05, 2.5], [2.65, 4.42], [4.58, 7.1], [7.26, 7.86]];
const PITCH = 1.2, PIER = 0.1, DEPTH = 0.14;

type Spec = {entrance: [number, number]; panel?: [number, number]; letters: [number, number]; erva?: [number, number]};
const SPECS: Record<'SE' | 'SW', Spec> = {
  SE: {entrance: [5.9, 8.9], panel: [25.1, 29.4], letters: [7.2, 13.2], erva: [16.9, 22.4]},
  SW: {entrance: [4.7, 10.6], letters: [7.0, 13.4]},
};

function curtainOps(L: number, s: Spec, fromLeft: (t: number) => number): Op[] {
  const n = Math.max(1, Math.round((L - 0.2) / PITCH)), bay = (L - 0.2) / n, ops: Op[] = [];
  for (let r = 0; r < ROWS.length; r++) for (let i = 0; i < n; i++) {
    const t0 = 0.1 + i * bay + PIER / 2, t1 = t0 + bay - PIER, mid = fromLeft((t0 + t1) / 2);
    if (s.panel && r >= 2 && mid > s.panel[0] && mid < s.panel[1]) continue;   // the dark grey box
    const door = r === 0 && mid > s.entrance[0] && mid < s.entrance[1];
    ops.push({t0, t1, y0: ROWS[r][0], y1: ROWS[r][1], depth: door ? 0.5 : DEPTH, back: 'glass', rev: 'frame'});
  }
  return ops;
}

function dress(acc: Acc, b: BuildingTools, f: Face, s: Spec, toT: (u: number) => number) {
  // mullion fins on every pier and the transom caps
  const n = Math.max(1, Math.round((f.L - 0.2) / PITCH)), bay = (f.L - 0.2) / n;
  for (let i = 0; i <= n; i++) { const t = 0.1 + i * bay; bar(acc, 'frame', f, t - 0.045, t + 0.045, 0.02, 7.9, 0, 0.16, {top: true, bottom: false}); }
  for (const [, y1] of ROWS.slice(0, -1)) bar(acc, 'frame', f, 0.05, f.L - 0.05, y1 + 0.02, y1 + 0.14, 0, 0.07);
  // fascia and coping
  bar(acc, 'stone', f, -0.05, f.L + 0.05, 7.9, TOP, 0, 0.14);
  // the door leaves' rail and canopy (glass on a slate frame)
  const [e0, e1] = [toT(s.entrance[0]), toT(s.entrance[1])].sort((p, q) => p - q);
  bar(acc, 'frame', f, e0, e1, 2.08, 2.16, -0.42, -0.36);
  for (let t = e0 + (e1 - e0) / 4; t < e1 - 0.1; t += (e1 - e0) / 4) bar(acc, 'frame', f, t - 0.04, t + 0.04, 0.05, 2.5, -0.42, -0.36, {top: false, bottom: false});
  bar(acc, 'slate', f, e0 - 0.4, e1 + 0.4, 2.78, 2.92, 0.16, 1.7);
  bar(acc, 'canopyGlass', f, e0 - 0.3, e1 + 0.3, 2.92, 3.02, 0.2, 1.6, {top: true, bottom: false});
  for (const t of [e0 - 0.3, (e0 + e1) / 2, e1 + 0.3]) bar(acc, 'slate', f, t - 0.04, t + 0.04, 2.92, 3.7, 0.16, 0.24, {top: true, bottom: false});
  // the dark grey panelled box with its joints
  if (s.panel) {
    const [p0, p1] = [toT(s.panel[0]), toT(Math.min(s.panel[1], f.L - 0.1))].sort((p, q) => p - q);
    bar(acc, 'slate', f, p0, p1, ROWS[2][0], ROWS[3][1], 0, 0.12, {top: false, bottom: true});
    for (const t of [p0 + (p1 - p0) / 2]) bar(acc, 'concrete', f, t - 0.02, t + 0.02, ROWS[2][0], ROWS[3][1], 0.12, 0.17, {top: false, bottom: false});
  }
  // lettering: "banne" (the face's uppercase glyphs) with the red tick and "centrum", and the cafe sign
  const place = (text: string, u0: number, u1: number, y: number, h: number, c: 'white' | 'red' | 'copper', o: number) => {
    const L = raisedLettering({text, heightM: h, maxWidthM: Math.abs(u1 - u0), depthM: 0.04, sides: false});
    const t = toT((u0 + u1) / 2), p = f.P(t, y, o);
    b.add(L.geometry, c, p[0], p[1], p[2], Math.atan2(f.n[0], f.n[1]));
  };
  place('BANNE', s.letters[0], s.letters[1] - 0.7, 5.45, 1.5, 'white', 0.16);
  place('CENTRUM', s.letters[1] - 3.2, s.letters[1] - 0.6, 4.62, 0.38, 'red', 0.16);
  {
    const t = toT(s.letters[1] - 0.45), tick = f.P(t, 6.3, 0.16);
    b.box(tick[0], 6.15, tick[2], 0.55, 0.32, 0.04, 'red', Math.atan2(f.n[0], f.n[1]));
  }
  if (s.erva) place('ERVA', s.erva[0], s.erva[1], 7.55, 0.9, 'copper', 0.16);
}

/** Roof-terrace railing a little in from the parapet: posts, mid rail, handrail. */
function railing(acc: Acc, f: Face) {
  const o0 = -0.42, o1 = -0.36, n = Math.max(1, Math.round(f.L / 1.5));
  /** A free-standing bar: bar() plus its back face, so it is closed. */
  const rail = (t0: number, t1: number, y0: number, y1: number, a: number, c: number, ends = {top: true, bottom: true}) => {
    bar(acc, 'slate', f, t0, t1, y0, y1, a, c, ends); rect(acc, 'slate', f, t1, t0, y0, y1, a);
  };
  for (let k = 0; k <= n; k++) { const t = 0.4 + (f.L - 0.8) * k / n; rail(t - 0.03, t + 0.03, TOP, TOP + 1.0, o0, o1, {top: false, bottom: false}); }
  rail(0.4, f.L - 0.4, TOP + 1.0, TOP + 1.08, o0 - 0.02, o1 + 0.02);
  rail(0.4, f.L - 0.4, TOP + 0.45, TOP + 0.5, o0, o1);
}

export function buildObaBanne(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  buildBlocks(b, acc, BLOCKS, (bl, f) => {
    if (bl.id === 'plant') {
      // louvred grey plant box (w01-127, over the parapet)
      return {wall: 'concrete', ops: f.L > 2 ? [{t0: 0.4, t1: f.L - 0.4, y0: TOP + 0.5, y1: TOP + 1.6, depth: 0.08, back: 'slate', rev: 'concrete'}] : [],
        extra: (a, ff) => bar(a, 'slate', ff, -0.03, ff.L + 0.03, 10.13, 10.3, 0, 0.06)};
    }
    if (bl.id === 'hood') {
      return {wall: 'stone', ops: f.L > 1.5 ? [{t0: 0.15, t1: f.L - 0.15, y0: TOP + 0.15, y1: 10.3, depth: 0.08, back: 'glass', rev: 'frame'}] : []};
    }
    const w = wallOf(f);
    if (w.name === 'party') return {wall: 'stone', ops: [], extra: railing};
    const s = SPECS[w.name];
    const fromLeft = (t: number) => near(f.b, w.left) ? t : f.L - t;
    const ops = curtainOps(f.L, s, fromLeft);
    return {wall: 'stone', ops, extra: (a, ff) => { dress(a, b, ff, s, fromLeft); railing(a, ff); }};
  }, 'slate', 'stone');
  acc.flush();
}
