/**
 * BARTS HQ, Moermanskkade 101 (BAG 0363100012240446, 2012), Houthavens. Native east/south metres
 * (moermanskkade-241-footprints.json). From the rectified panoramas:
 *  - west front (w03-251, 45.2 px/m): an open undercroft to 4.2 m between round-cornered concrete piers with four raised
 *    loading-dock doors and a glazed entrance set 2.5 m back; a 1.2 m concrete slab band; a recessed first-floor
 *    ribbon behind a balcony rail (5.4-7.5 m); a band; a flush second-floor ribbon (8.8-12.3 m) on a 1.82 m mullion
 *    pitch with three door units; a top band to 13.6 m and a roof-terrace rail;
 *  - two set-back glazed penthouse storeys with a full-height glass stair tower in the middle of the west side, under a
 *    thin white roof wing that oversails them (wing top at 3DBAG's roof max, about 25.2 m);
 *  - the east waterfront ends (w04-71, w05-73): full-height glazing behind a weathered-oak diagrid in a white concrete
 *    portal frame, the BARTS entrance in a timber frame.
 * The 77.5 m north and south sides have no panorama: they carry the west front's band-and-ribbon system (inferred).
 *
 * Frame: x east, z south, y up from the 3DBAG ground (-0.87 m NAP), origin = the catalogue's surveyed anchor.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './moermanskkade-241-footprints.json';
import {Acc, type C} from './tier-kit';
import {bar, buildBlocks, cutWall, rect, type Block, type Face, type FaceDesign, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/** Levels measured on w03-251 (m above ground). */
export const BARTS = {under: 4.2, f1: [5.4, 7.5] as [number, number], f2: [8.8, 12.3] as [number, number], top: 13.6, pent: [13.6, 24.4] as [number, number], wing: 0.5};
const bearingOf = (f: Face) => ((Math.atan2(f.n[0], -f.n[1]) * 180 / Math.PI) + 360) % 360;
const near = (a: number, b: number, tol = 25) => Math.abs(((a - b + 540) % 360) - 180) < tol;

type G = Op & {grid?: [number, number]};
const glass = (t0: number, t1: number, y0: number, y1: number, depth: number, grid?: [number, number]): G => ({t0, t1, y0, y1, depth, back: 'glass', rev: 'concrete', grid});

/** A bar closed at its back too (for bars that do not stand on a surface). */
function shut(acc: Acc, c: C, f: Face, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) {
  bar(acc, c, f, t0, t1, y0, y1, o0, o1);
  rect(acc, c, f, t1, t0, y0, y1, o0);
}

function grids(acc: Acc, f: Face, kept: Op[]) {
  for (const o of kept as G[]) {
    if (!o.grid || o.back !== 'glass') continue;
    const [pt, py] = o.grid, back = -o.depth, front = back + 0.1;
    const nt = Math.max(1, Math.round((o.t1 - o.t0) / pt)), ny = Math.max(1, Math.round((o.y1 - o.y0) / py));
    for (let k = 1; k < nt; k++) { const t = o.t0 + (o.t1 - o.t0) * k / nt; bar(acc, 'frame', f, t - 0.05, t + 0.05, o.y0, o.y1, back, front); }
    for (let k = 1; k < ny; k++) { const y = o.y0 + (o.y1 - o.y0) * k / ny; bar(acc, 'frame', f, o.t0, o.t1, y - 0.05, y + 0.05, back, front); }
  }
}

export function buildMoermanskkade241(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  const ring = (source.facadeRing as PlanPoint[]);

  // penthouse: the old builder's inset rectangle on the long axis (e1, bearing 341)
  const e0 = ring[1], e1 = ring[2], L1 = Math.hypot(e1[0] - e0[0], e1[1] - e0[1]);
  const U: PlanPoint = [(e1[0] - e0[0]) / L1, (e1[1] - e0[1]) / L1], N: PlanPoint = [-U[1], U[0]];
  const cx = -18.2, cz = 0.6, pw = 62.0, pd = 22.0;
  const P = (u: number, v: number): PlanPoint => [cx + U[0] * u + N[0] * v, cz + U[1] * u + N[1] * v];
  const pent: PlanPoint[] = [P(-pw / 2, -pd / 2), P(pw / 2, -pd / 2), P(pw / 2, pd / 2), P(-pw / 2, pd / 2)];

  const blocks: Block[] = [
    {id: 'main', ring, base: 0, top: BARTS.top},
    {id: 'pent', ring: pent, base: BARTS.top, top: BARTS.pent[1]},
  ];

  const design = (bl: Block, f: Face): FaceDesign | null => {
    const br = bearingOf(f), L = f.L;
    if (L < 1.5) return {wall: 'stone', ops: []};
    if (bl.id === 'pent') {
      // two glazed storeys; on the west side a full-height glass stair tower in the middle (w03-251)
      const ops: Op[] = [];
      const west = near(br, 251);
      const mid = L / 2, tw = west ? 2.6 : 0;
      for (const [y0, y1] of [[BARTS.top + 0.5, 18.0], [18.6, BARTS.pent[1] - 0.4]] as [number, number][]) {
        if (west) { ops.push(glass(0.6, mid - tw - 0.3, y0, y1, 0.25, [1.8, 9])); ops.push(glass(mid + tw + 0.3, L - 0.6, y0, y1, 0.25, [1.8, 9])); }
        else ops.push(glass(0.6, L - 0.6, y0, y1, 0.25, [1.8, 9]));
      }
      if (west) ops.push(glass(mid - tw, mid + tw, BARTS.top + 0.2, BARTS.pent[1] - 0.2, 0.25, [1.3, 1.6]));
      return {wall: 'concrete', ops, extra: (a, ff, kept) => { grids(a, ff, kept); }};
    }
    if (near(br, 72) && L <= 6) return {wall: 'stone', ops: [glass(0.5, L - 0.5, 0.25, 12.5, 0.3, [1.1, 1.4])], extra: grids};
    if (near(br, 72) && L > 6) {
      // east waterfront ends: full-height glazing behind the oak diagrid (w04-71, w05-73)
      // a curtain wall: the glass is the wall here, mullions on a 3.27 m pitch, transoms, the mezzanine slab edge at 9.0-9.4 m
      return {wall: 'glass', ops: [], extra: (a, ff) => {
        const n = Math.max(1, Math.round(ff.L / 3.27));
        for (let k = 0; k <= n; k++) { const t = Math.min(ff.L - 0.35, Math.max(0.35, k * ff.L / n)); bar(a, 'slate', ff, t - 0.06, t + 0.06, 0, BARTS.top, 0, 0.12); }
        for (const y of [0.25, 4.6, 13.0]) bar(a, 'slate', ff, 0, ff.L, y - 0.05, y + 0.05, 0, 0.1);
        bar(a, 'concrete', ff, 0, ff.L, 9.0, 9.4, 0, 0.14);
      }};
    }
    if (L < 6) return {wall: 'stone', ops: []};
    // west front (measured) and the long sides (inferred): undercroft, two ribbons, bands
    const west = near(br, 251);
    const ops: Op[] = [
      {t0: 0.9, t1: L - 0.9, y0: 0, y1: BARTS.under, depth: 2.5, back: west ? null : 'concrete', rev: 'stone'},
      glass(0.9, L - 0.9, BARTS.f1[0], BARTS.f1[1], 1.5, [1.82, 3]),
      glass(0.9, L - 0.9, BARTS.f2[0], BARTS.f2[1], 0.25, [1.82, 3.5]),
    ];
    return {wall: 'stone', ops, extra: (a, ff) => {
      grids(a, ff, ops.filter(o => o.back === 'glass'));
      if (west) {
        // West undercroft back wall: cut the glazed entrance into the concrete back wall (0.20 m reveal, not a proud sticker)
        const backF: Face = {...ff, L: ff.L - 1.8, P: (t, y, o) => ff.P(t + 0.9, y, o - 2.5)};
        cutWall(a, backF, 0, BARTS.under, 'concrete', [
          {t0: 17.8 - 0.9, t1: 22.0 - 0.9, y0: 0.05, y1: 3.9, depth: 0.2, back: 'glass', rev: 'frame'},
        ]);
        for (let t = 17.85; t < 22.1; t += 0.7) bar(a, 'frame', ff, t - 0.05, t + 0.05, 0.05, 3.9, -2.7, -2.55);
        bar(a, 'frame', ff, 17.8, 22.0, 3.9, 4.0, -2.5, -2.28);
      }
      // undercroft piers at the face, about every 11 m (w03-251: at 1.9, 14.2, 22.8 and 32.7 m on the west front)
      const np = Math.max(2, Math.round((ff.L - 1.8) / 11) + 1);
      const piers = west ? [1.9, 14.2, 22.8, 32.7] : Array.from({length: np}, (_, k) => 1.5 + k * (ff.L - 3) / (np - 1));
      for (const t of piers) bar(a, 'stone', ff, t - 0.45, t + 0.45, 0, BARTS.under, -2.5, -0.3);
      // dock doors on the undercroft's back wall
      const docks = west ? [8.3, 10.8, 23.5, 25.9] : piers.slice(0, -1).map((p, k) => (p + piers[k + 1]) / 2);
      for (const t of docks) { rect(a, 'dark', ff, t - 1.05, t + 1.05, 1.3, 3.4, -2.38); bar(a, 'frame', ff, t - 1.25, t + 1.25, 0, 1.3, -2.5, -2.2); bar(a, 'frame', ff, t - 1.15, t - 1.05, 1.3, 3.4, -2.5, -2.28); bar(a, 'frame', ff, t + 1.05, t + 1.15, 1.3, 3.4, -2.5, -2.28); }
      // first-floor balcony rail (handrail and a bottom rail) and the roof-terrace rail
      // (posts stand on the balcony floor, the handrail spans the recess from reveal to reveal)
      shut(a, 'frame', ff, 0.9, ff.L - 0.9, BARTS.f1[0] + 1.0, BARTS.f1[0] + 1.06, -0.15, -0.05);
      for (let t = 1.5; t < ff.L - 1; t += 1.82) shut(a, 'frame', ff, t - 0.03, t + 0.03, BARTS.f1[0], BARTS.f1[0] + 1.0, -0.13, -0.07);
      // the slab bands' drip joints
      for (const y of [BARTS.f1[0] - 0.05, BARTS.f2[0] - 0.05, BARTS.f2[1] + 0.6]) bar(a, 'concrete', ff, 0, ff.L, y - 0.03, y + 0.03, 0, 0.1);
    }};
  };
  buildBlocks(b, acc, blocks, design, 'concrete', 'stone');

  // roof wing over the penthouse (top at 3DBAG's roof max, 25.2 m), oversailing it 5.5 m on the long sides and 4 m at the ends (w03-251: the wing spans nearly the whole west front)
  {
    const ang = Math.atan2(N[0], N[1]);
    b.box(cx, BARTS.pent[1], cz, pw + 8.0, BARTS.wing, pd + 11.0, 'stone', ang);
  }

  // oak diagrid and white portal frames on the east waterfront ends (edges 4 and 8 of the BAG ring)
  for (const i of [4, 8]) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len, nx = -uz, nz = ux, ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];
    const [tx, tz] = pt(len / 2, 0.34);
    b.box(tx, BARTS.top - 1.15, tz, len - 0.1, 1.15, 0.68, 'stone', ang);
    for (const s of [0.48, len - 0.48]) { const [px, pz] = pt(s, 0.34); b.box(px, 0, pz, 0.9, BARTS.top - 1.15, 0.68, 'stone', ang); }
    const strut = (u0: number, y0: number, u1: number, y1: number, out: number) => {
      const [x0, z0] = pt(u0, out), [x1, z1] = pt(u1, out);
      const p0 = new T.Vector3(x0, y0, z0), p1 = new T.Vector3(x1, y1, z1), dir = new T.Vector3().subVectors(p1, p0), bl = dir.length();
      dir.normalize();
      const normal = new T.Vector3(nx, 0, nz), side = new T.Vector3().crossVectors(dir, normal).normalize();
      const g = new T.BoxGeometry(0.46, bl, 0.16).applyMatrix4(new T.Matrix4().makeBasis(side, dir, normal)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      b.add(g, 'ochre');
    };
    const margin = 1.0, span = len - 2 * margin, nDiag = i === 8 ? 4 : 3, step = span / nDiag;
    for (let d = 0; d < nDiag; d++) {
      const uL = margin + d * step + 0.3, uR = margin + (d + 1) * step - 0.3;
      strut(uL, 0.5, uR, BARTS.top - 1.2, 0.34);
      strut(uR, 0.5, uL, BARTS.top - 1.2, 0.52);
    }
    if (i === 4) {
      const [ex, ez] = pt(4.68, 0.28);
      b.box(ex, 0.05, ez, 2.2, 3.6, 0.28, 'ochre', ang);
      const [egx, egz] = pt(4.68, 0.47);
      b.box(egx, 0.1, egz, 1.6, 3.15, 0.1, 'frame', ang);
    }
  }
  acc.flush();
}
