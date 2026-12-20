import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Acc} from './tier-kit';
import {bar, buildBlocks, inBlock, quad, rect as faceRect, type Block, type Face, type Op} from './block-massing-kit';
import {raisedLettering} from './ornament-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * Spinoza20first and Sporthal Bajeskwartier, H.J.E. Wenckebachweg 44 (BAG 0363100012253721, 2022). Rebuilt 2026-12-17
 * (lane lowpoly-libs-b) from the Gemeente Amsterdam panoramas listed in spinoza20first-inventory.json.
 *
 * What the photos show (w01-62, its 2024 twin, w07-62, w08-62; the other walls have no panorama and are inferred):
 *  - a deep pale concrete frame over every front: square columns ~0.9 m wide on a ~3.67 m grid and a beam at every floor
 *    (storeys 4.5 / 4.5 / 4.4 / 4.2 m), standing ~0.55 m proud of the infill;
 *  - infill per bay: a narrow window (dark blind down in about a third of them) over a louvred spandrel, beside a panel of
 *    grey vertically ribbed metal; the ground floor glazed doors and windows between ribbed panels;
 *  - a two-storey entrance undercroft in the middle of the main front (14 m wide) with a stair up along its ribbed back wall;
 *  - three storeys along the street, a fourth on the north half whose frame runs on over an open roof terrace at the north
 *    end, a dark-clad set-back storey behind the frame on the south half, the SPINOZA20FIRST sign on the roof edge;
 *  - to the south the Sporthal: a ribbed grey box cantilevered over the frame (SPORTHAL BAJESKWARTIER letters), and a
 *    fenced roof play cage under solar panels behind the frame (w07-62).
 *
 * Frame: native east/south metres (spinoza20first-footprints.json); plan laid out in (u, v): u along the NE front from its
 * south end (13.49, 4.28), v out of it (the building at v < 0, 33.8 m deep).
 */
type V = PlanPoint;
const A0: V = [13.489, 4.278], Q0: V = [-22.72, -63.637];
const LEN = Math.hypot(Q0[0] - A0[0], Q0[1] - A0[1]);
const U: V = [(Q0[0] - A0[0]) / LEN, (Q0[1] - A0[1]) / LEN], N: V = [-U[1], U[0]];
const xz = (u: number, v: number): V => [A0[0] + U[0] * u + N[0] * v, A0[1] + U[1] * u + N[1] * v];
const uvOf = (p: V): [number, number] => { const r = [p[0] - A0[0], p[1] - A0[1]]; return [r[0] * U[0] + r[1] * U[1], r[0] * N[0] + r[1] * N[1]]; };
const rect = (u0: number, u1: number, v0: number, v1: number): V[] => [xz(u0, v0), xz(u1, v0), xz(u1, v1), xz(u0, v1)];

const D = -33.8;                          // rear line
const F1 = 4.5, F2 = 9.0, F3 = 13.4, F4 = 17.6, DARK_TOP = 17.4;
const PITCH = 76.9 / 21;                  // 21 bays on the 76.9 m main front (w01-62)
const COL = 0.9, BEAM = 0.6, PROUD = 0.55;
const NOTCH: [number, number] = [33.9, 47.8], NOTCH_D = 5.0;
const hash = (...k: number[]) => { let h = 2166136261; for (const v of k) { h ^= Math.round(v * 31) & 0xffff; h = Math.imul(h, 16777619); h ^= h >>> 13; } return ((h >>> 0) % 10007) / 10007; };

export function buildSpinoza20first(_w: number, _d: number, b: BuildingTools) {
  const blocks: Block[] = [
    // ground and first floor (0 -> 9.0 m), the undercroft notch left open
    {id: 'b0', ring: [xz(0, D), xz(76.9, D), xz(76.9, 0), xz(NOTCH[1], 0), xz(NOTCH[1], -NOTCH_D), xz(NOTCH[0], -NOTCH_D), xz(NOTCH[0], 0), xz(0, 0)], base: 0, top: F2, roof: false},
    {id: 'b0-hall', ring: rect(-17.3, 0, D, 0), base: 0, top: F2, roof: false},
    {id: 'b0-cage', ring: rect(-36, -17.3, D, 0), base: 0, top: F2},
    {id: 'b0-rear', ring: rect(-9.0, 13.3, -37.5, D), base: 0, top: F2, roof: false},
    // second floor (9.0 -> 13.4 m)
    {id: 'b1', ring: rect(0, 76.9, D, 0), base: F2, top: F3},
    {id: 'b1-rear', ring: rect(-30, -17.3, D, -23), base: F2, top: F3},
    {id: 'hall', ring: rect(-17.3, 0, D, 1.6), base: F2, top: F3},
    {id: 'b1-bump', ring: rect(-9.0, 13.3, -37.5, D), base: F2, top: F3},
    // third floor: the framed storey on the north half, the dark set-back storey on the south half
    {id: 'b2', ring: rect(40.8, 62, D, 0), base: F3, top: F4},
    {id: 'b2-n', ring: rect(62, 76.9, D, -5), base: F3, top: F4},
    {id: 'dark', ring: rect(-17.3, 40.8, D, -4), base: F3, top: DARK_TOP},
  ];
  const floorsOf: Record<string, number[]> = {b0: [0, F1], b1: [F2], b2: [F3]};
  const kind = (id: string) => id.startsWith('b0') ? 'b0' : id.startsWith('b1') ? 'b1' : id.startsWith('b2') ? 'b2' : id;
  const isFront = (f: Face) => f.n[0] * N[0] + f.n[1] * N[1] > 0.95;
  /** Column positions (t) on a face: the global grid on the front, an even division elsewhere. */
  const columns = (f: Face): number[] => {
    if (isFront(f)) {
      const u0 = uvOf([f.P(0, 0, 0)[0], f.P(0, 0, 0)[2]])[0], dir = Math.sign(f.u[0] * U[0] + f.u[1] * U[1]);
      const out = [0, f.L];
      for (let k = -12; k <= 22; k++) { const t = (k * PITCH - u0) * dir; if (t > 0.5 && t < f.L - 0.5) out.push(t); }
      return [...new Set(out)].sort((a, c) => a - c);
    }
    const n = Math.max(1, Math.round(f.L / PITCH));
    return Array.from({length: n + 1}, (_, i) => i * f.L / n);
  };
  /** Infill of one bay in one storey: window over louvres beside a ribbed panel (gf: glazed door or window). */
  /** `south`: the bays south of the set-back storey on the main front (u < 19.5), where the first floor has wide windows
   * behind dark blinds and the second floor full-width grilles (w01-62). */
  const bayOps = (t0: number, t1: number, fl: number, ceil: number, seed: number, gf: boolean, south = false): Op[] => {
    const r = hash(seed, t0, fl), w = t1 - t0;
    if (w < 1.2) return [];
    if (gf) {
      const ww = Math.min(w - 0.3, r < 0.5 ? 1.9 : 1.4), left = r < 0.25 || r > 0.75;
      const a = left ? t0 + 0.1 : t1 - 0.1 - ww;
      return [{t0: a, t1: a + ww, y0: 0.05, y1: ceil - 0.6, depth: 0.2, back: r > 0.85 ? 'dark' : 'glass', rev: 'dark'}];
    }
    if (south && fl > F2) return [{t0: t0 + 0.15, t1: t1 - 0.15, y0: fl + 0.35, y1: ceil - 0.15, depth: 0.15, back: 'dark', rev: 'dark'}];
    const ww = Math.min(w - 0.4, south ? 2.0 : 1.2), left = r < 0.5;
    const a = left ? t0 + 0.1 : t1 - 0.1 - ww;
    return [
      {t0: a, t1: a + ww, y0: fl + 0.35, y1: fl + 0.95, depth: 0.12, back: 'dark', rev: 'dark'},
      {t0: a, t1: a + ww, y0: fl + 1.05, y1: ceil - 0.15, depth: 0.2, back: hash(seed, t1, fl, 3) < (south ? 0.7 : 0.3) ? 'dark' : 'glass', rev: 'dark'},
    ];
  };
  const ribs = (acc: Acc, f: Face, t0: number, t1: number, y0: number, y1: number, kept: Op[], step = 0.3, cols: number[] = []) => {
    for (let t = t0 + step / 2; t < t1 - 0.05; t += step) {
      if (cols.some(c => Math.abs(t - c) < COL / 2 + 0.08)) continue;
      if (kept.some(o => t > o.t0 - 0.06 && t < o.t1 + 0.06 && y1 > o.y0 && y0 < o.y1)) continue;
      bar(acc, 'stone', f, t - 0.03, t + 0.03, y0, y1, 0, 0.1, {top: true, bottom: false});
    }
  };
  /** The concrete frame on a face: columns on the grid, a beam centred on every floor line inside the block and one under its
   * top (the block above draws no beam at its base). */
  /** A bar closed at the back 5 mm inside the wall (no open loop along the wall line). */
  const solid = (acc: Acc, f: Face, t0: number, t1: number, y0: number, y1: number, o1: number) => {
    bar(acc, 'concrete', f, t0, t1, y0, y1, -0.005, o1);
    faceRect(acc, 'slate', f, t1, t0, y0, y1, -0.005);
  };
  /** Parts [t0, t1] of a face at height y not standing inside another block (sampled every 0.25 m, 0.3 m out). */
  const exposed = (bl: Block, f: Face, y: number): [number, number][] => {
    const out: [number, number][] = [];
    let start = -1;
    const n = Math.max(2, Math.ceil(f.L / 0.25));
    for (let i = 0; i <= n; i++) {
      const t = Math.min(f.L, i * f.L / n), p = f.P(t, y, 0.3);
      const free = i < n && !blocks.some(o => o !== bl && y >= o.base && y < o.top && inBlock(o, [p[0], p[2]]));
      if (free && start < 0) start = t;
      if ((!free || i === n) && start >= 0) { out.push([start, i === n && free ? f.L : t]); start = -1; }
    }
    return out.filter(([a, c]) => c - a > 0.3);
  };
  /** The concrete frame on a face: columns on the grid, a beam on every floor line inside the block and one under its top
   * (5 cm over it, so the column ends and the block above hide in it); only where the face is not inside another block. */
  const frame = (acc: Acc, bl: Block, f: Face, cols: number[], beams: number[]) => {
    const mid = (bl.base + bl.top) / 2, runs = exposed(bl, f, mid);
    const inRun = (t: number) => runs.some(([a, c]) => t > a - 0.05 && t < c + 0.05);
    // a corner column is skipped where the corner is re-entrant (another block's wall runs on beyond the face end)
    const reentrant = (t: number) => {
      if (t > 0.01 && t < f.L - 0.01) return false;
      const p = f.P(t < 0.01 ? -0.4 : f.L + 0.4, mid, 0.3);
      return blocks.some(o => o !== bl && mid >= o.base && mid < o.top && inBlock(o, [p[0], p[2]]));
    };
    for (const t of cols) if (inRun(t) && !reentrant(t)) solid(acc, f, Math.max(0, t - COL / 2), Math.min(f.L, t + COL / 2), bl.base, bl.top - 0.05, PROUD);
    for (const [a, c] of exposed(bl, f, bl.top - 0.3)) {
      for (const y of beams) solid(acc, f, a, c, y - BEAM / 2, y + BEAM / 2, PROUD + 0.1);
      solid(acc, f, a, c, bl.top - BEAM, bl.top + 0.05, PROUD + 0.1);
    }
  };
  const acc = new Acc(b);
  let seed = 0;
  buildBlocks(b, acc, blocks, (bl, f) => {
    seed++;
    const k = kind(bl.id);
    if (bl.id === 'hall') {
      // ribbed grey sports-hall box, no windows on the street (w08-62); small vents
      return {wall: 'stone', ops: [], extra: (a, ff) => { for (const [r0, r1] of exposed(bl, ff, (bl.base + bl.top) / 2)) { ribs(a, ff, r0, r1, bl.base + 0.05, bl.top - 0.25, [], 0.25); bar(a, 'stone', ff, r0, r1, bl.top - 0.2, bl.top + 0.05, 0, 0.14); } }};
    }
    if (bl.id === 'dark') {
      const n = Math.max(1, Math.round(f.L / PITCH)), p = f.L / n, o: Op[] = [];
      for (let i = 0; i < n; i++) { const t0 = i * p + (p - 1.4) / 2; o.push({t0, t1: t0 + 1.4, y0: F3 + 0.9, y1: DARK_TOP - 0.7, depth: 0.2, back: 'glass', rev: 'dark'}); }
      return {wall: 'greyBrick', ops: o, extra: (a, ff) => bar(a, 'slate', ff, 0, ff.L, DARK_TOP - 0.25, DARK_TOP, 0, 0.12)};
    }
    const floors = floorsOf[k], cols = columns(f), ops: Op[] = [];
    const notchBack = bl.id === 'b0' && isFront(f) && Math.abs(uvOf([f.a[0], f.a[1]])[1] + NOTCH_D) < 0.1;
    for (const fl of floors) {
      const ceil = fl === 0 ? F1 : fl === F1 ? F2 : fl === F2 ? F3 : F4;
      for (let i = 0; i + 1 < cols.length; i++) {
        const t0 = cols[i] + COL / 2 * (cols[i] > 0 ? 1 : 0) + 0.05, t1 = cols[i + 1] - COL / 2 * (cols[i + 1] < f.L ? 1 : 0) - 0.05;
        if (notchBack) {
          // undercroft back wall: glazed doors on the ground, a row of windows on the first floor (w01-62)
          if (fl === 0) { if (i % 2 === 0) ops.push({t0: t0 + 0.2, t1: t1 - 0.2, y0: 0.05, y1: 3.0, depth: 0.2, back: 'glass', rev: 'dark'}); }
          else ops.push({t0: t0 + 0.3, t1: t1 - 0.3, y0: fl + 1.2, y1: fl + 3.2, depth: 0.2, back: 'glass', rev: 'dark'});
          continue;
        }
        const pc = f.P((t0 + t1) / 2, 0, 0), uc = uvOf([pc[0], pc[2]])[0], south = isFront(f) && uc > 0 && uc < 19.5;
        ops.push(...bayOps(t0 + (cols[i] === 0 ? COL / 2 : 0), t1 - (cols[i + 1] === f.L ? COL / 2 : 0), fl === 0 ? 0 : fl + BEAM / 2, ceil - BEAM / 2, seed * 13 + i, fl === 0, south));
      }
    }
    return {wall: 'stone', ops, extra: (a, ff, kept) => {
      for (const fl of floors) {
        const ceil = fl === 0 ? F1 : fl === F1 ? F2 : fl === F2 ? F3 : F4;
        for (const [r0, r1] of exposed(bl, ff, (fl + ceil) / 2)) ribs(a, ff, r0, r1, fl === 0 ? 0.05 : fl + BEAM / 2 + 0.05, ceil - BEAM / 2 - 0.05, kept, 0.3, notchBack ? [] : cols);
      }
      if (notchBack) return; // the undercroft back wall stands behind the frame line
      frame(a, bl, ff, cols, floors.filter(y => y > bl.base));
    }};
  }, 'slate', 'stone');

  // ---- free-standing frame over the open fronts: the north roof terrace (third floor) and the south play cage (second)
  const freeFrame = (u0: number, u1: number, y0: number, y1: number, startColumn = false) => {
    const g = (u: number, v: number) => xz(u, v);
    const ang = Math.atan2(N[0], N[1]);
    // columns on the grid strictly between the ends (the block's own corner column stands at u0), the far end 10 cm clear
    const us: number[] = startColumn ? [u0 + COL / 2] : [];
    for (let k = Math.ceil(u0 / PITCH + 0.2); k * PITCH <= u1 + 1e-6; k++) us.push(Math.min(k * PITCH, u1 - COL / 2 - 0.1));
    for (const u of us) {
      const c = g(u, PROUD / 2 - 0.3);
      b.box(c[0], y0 - 0.1, c[1], COL, y1 - y0 + 0.1, PROUD + 0.6, 'concrete', ang);
    }
    const c = g((u0 + u1) / 2, PROUD / 2 - 0.3);
    b.box(c[0], y1 - BEAM, c[1], u1 - u0, BEAM, PROUD + 0.6, 'concrete', ang);
  };
  freeFrame(62, 76.9, F3, F4);
  freeFrame(-36, -17.3, F2, F3, true);
  // the north terrace: railing, side beam back to the set-back wall
  {
    const ang = Math.atan2(N[0], N[1]), c = xz(69.45, -0.6);
    b.box(c[0], F3 + 1.05, c[1], 14.9 - 0.2, 0.06, 0.06, 'dark', ang);
    for (let u = 62.6; u < 76.5; u += 1.2) { const p = xz(u, -0.6); b.box(p[0], F3 - 0.05, p[1], 0.05, 1.1, 0.05, 'dark', ang); }
    const s = xz(76.9 - COL / 2, -3.0); b.box(s[0], F4 - BEAM, s[1], COL, BEAM, 4.4, 'concrete', ang);
  }
  // the play cage on the Sporthal roof (w07-62): a mesh fence of posts and rails, solar panels on a frame above
  {
    const ang = Math.atan2(N[0], N[1]);
    const fence = (pts: [number, number][]) => {
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ua, va] = pts[i], [ub, vb] = pts[i + 1], L = Math.hypot(ub - ua, vb - va), n = Math.max(1, Math.round(L / 0.35));
        const d = [xz(ub, vb)[0] - xz(ua, va)[0], xz(ub, vb)[1] - xz(ua, va)[1]], ea = Math.atan2(-d[1], d[0]);
        for (let j = 0; j <= n; j++) { const p = xz(ua + (ub - ua) * j / n, va + (vb - va) * j / n); b.box(p[0], F2 - 0.05, p[1], 0.04, 3.45, 0.04, 'dark', ea); }
        for (const y of [F2 + 1.1, F2 + 3.35]) { const m = xz((ua + ub) / 2, (va + vb) / 2); b.box(m[0], y, m[1], L, 0.06, 0.06, 'dark', ea); }
      }
    };
    fence([[-17.6, -1.0], [-35.6, -1.0], [-35.6, -21.5]]);
    for (let i = 0; i < 4; i++) {
      const u = -35.5 + i * 4.3, c = xz(u + 2, -12);
      const g = new T.BoxGeometry(4.0, 0.08, 21).rotateX(0.12);
      b.add(g, 'slate', c[0], F3 + 0.6, c[1], ang);
      for (const v of [-2.5, -19.5]) { const p = xz(u + 2, v); b.box(p[0], F2 - 0.05, p[1], 0.12, F3 + 0.6 - F2, 0.12, 'dark', ang); }
    }
  }
  // ---- the undercroft: beam over its mouth, soffit, the stair up along the back wall with its ribbed balustrade
  {
    const ang = Math.atan2(N[0], N[1]);
    const c = xz((NOTCH[0] + NOTCH[1]) / 2, PROUD / 2 - 0.3);
    b.box(c[0], F2 - BEAM - 0.2, c[1], NOTCH[1] - NOTCH[0] - 0.1, BEAM + 0.2, PROUD + 0.6, 'concrete', ang);
    const q = [xz(NOTCH[0], -NOTCH_D), xz(NOTCH[1], -NOTCH_D), xz(NOTCH[1], 0), xz(NOTCH[0], 0)].map(p => [p[0], F2, p[1]]);
    const ny = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]);
    if (ny < 0) quad(acc, 'concrete', q[0], q[1], q[2], q[3]); else quad(acc, 'concrete', q[0], q[3], q[2], q[1]);
    // stair: a closed wedge from the ground at u 35.5 to the first-floor landing at u 44.5, 2.2 m wide against the back wall
    const sh = new T.Shape([new T.Vector2(0, 0), new T.Vector2(9.0, 0), new T.Vector2(9.0, F1), new T.Vector2(0, 0.05)]);
    const g = new T.ExtrudeGeometry(sh, {depth: 2.2, bevelEnabled: false}).toNonIndexed();
    // local x along +u, y up, z along +v (out from the back wall)
    const m = new T.Matrix4().makeBasis(new T.Vector3(U[0], 0, U[1]), new T.Vector3(0, 1, 0), new T.Vector3(N[0], 0, N[1]));
    const o = xz(35.5, -NOTCH_D + 0.02);
    g.applyMatrix4(m); g.translate(o[0], 0, o[1]);
    b.add(g, 'stone');
    const l = xz(46.1, -NOTCH_D + 1.13); b.box(l[0], F1 - 0.3, l[1], 3.2, 0.3, 2.2, 'concrete', ang);
    const r = xz(40.0, -NOTCH_D + 2.3); b.box(r[0], F1 + 0.05, r[1], 12.0, 1.0, 0.04, 'canopyGlass', ang);
  }
  // ---- the hall box's cantilever soffit over the frame (v 0 -> 1.6)
  {
    const q = [xz(-17.3, 0), xz(0, 0), xz(0, 1.6), xz(-17.3, 1.6)].map(p => [p[0], F2, p[1]]);
    const ny = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]);
    if (ny < 0) quad(acc, 'frame', q[0], q[1], q[2], q[3]); else quad(acc, 'frame', q[0], q[3], q[2], q[1]);
  }
  // ---- signs: SPINOZA20FIRST on the north roof edge (w01-62), SPORTHAL BAJESKWARTIER on the hall box (w08-62)
  {
    const ang = Math.atan2(N[0], N[1]);
    const board = xz(71.5, -0.2); b.box(board[0], F4 - 0.2, board[1], 9.0, 1.1, 0.2, 'slate', ang);
    const L = raisedLettering({text: 'SPINOZA20FIRST', heightM: 0.6, maxWidthM: 7.4, depthM: 0.05});
    const lp = xz(72.2, -0.08); b.add(L.geometry, 'white', lp[0], F4 + 0.45, lp[1], ang);
    const cube = new T.BoxGeometry(0.9, 0.9, 0.9).rotateX(Math.PI / 4).rotateZ(Math.PI / 4);
    const cp = xz(66.7, -0.2); b.add(cube, 'blue', cp[0], F4 + 0.45, cp[1], ang);
    const S = raisedLettering({text: 'SPORTHAL BAJESKWARTIER', heightM: 0.75, maxWidthM: 10.5, depthM: 0.08});
    const sp = xz(-11.0, 1.6 + 0.12); b.add(S.geometry, 'white', sp[0], F3 - 1.0, sp[1], ang);
  }
  acc.flush();
}
