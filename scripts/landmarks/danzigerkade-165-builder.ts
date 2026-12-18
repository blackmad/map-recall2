import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './danzigerkade-165-footprints.json';
import {upwardRoofPlane} from './house-geometry';
import {Acc} from './tier-kit';
import {bar, cutWall, faceOf, quad, type Face, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * Danzigerkade 165 (PVH Europe / Tommy Hilfiger HQ — MVSA Architects, 2018).
 * Native east/south metres from BAG pand 0363100012240529 (danzigerkade-165-footprints.json).
 *
 * Massing from 3DBAG LoD2.2 + Amsterdam panoramas:
 *  - Full 13-vertex BAG footprint forms the low 1-storey sculptural white folded-origami podium & glass lobby (0..4.40 m),
 *    leaving the west prow (X: -32.8..-19) open as a dramatic low entrance pavilion.
 *  - 11-storey cantilevered tower rises on the central/eastern ~950 m2 footprint (4.40..45.70 m) with a flared white
 *    boat-prow belly (7.0..11.4 m), ten bold 1.30 m-deep pure-white cantilevered horizontal blade fins, continuous dark
 *    ribbon glazing, and a solid white sculptural west shear spine.
 *  - Facade pass 2026-12-17 (lane halls): podium and tower walls are cut walls (block-massing-kit) with their glazing as
 *    recessed openings; blades and belly are knife-edged wedges (w01-322); the west end carries recessed loggias (w04-254).
 *  - Stepped 12th-storey upper plateau (45.70..49.60 m, matching 3DBAG's 498 m2 49.6 m plate) + rooftop skylight (50.85 m).
 */
export function buildDanzigerkade165(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const fullRing = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  function closedPrism(shape: T.Shape, bottom: number, top: number): T.BufferGeometry {
    const g = new T.ExtrudeGeometry(shape, {depth: top - bottom, bevelEnabled: false});
    g.rotateX(Math.PI / 2);
    g.translate(0, top, 0);
    g.computeVertexNormals();
    return g;
  }

  function offsetRing(pts: [number, number][], dist: number): [number, number][] {
    const n = pts.length;
    const out: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const prev = pts[(i - 1 + n) % n];
      const cur = pts[i];
      const next = pts[(i + 1) % n];
      const dx1 = cur[0] - prev[0], dz1 = cur[1] - prev[1];
      const l1 = Math.hypot(dx1, dz1) || 1;
      const n1x = -dz1 / l1, n1z = dx1 / l1;
      const dx2 = next[0] - cur[0], dz2 = next[1] - cur[1];
      const l2 = Math.hypot(dx2, dz2) || 1;
      const n2x = -dz2 / l2, n2z = dx2 / l2;
      let mx = n1x + n2x, mz = n1z + n2z;
      const ml = Math.hypot(mx, mz);
      if (ml < 1e-4) {
        out.push([cur[0] + n2x * dist, cur[1] + n2z * dist]);
      } else {
        mx /= ml;
        mz /= ml;
        const dot = Math.max(0.65, mx * n2x + mz * n2z);
        const scale = Math.min(1.45, 1 / dot) * dist;
        out.push([cur[0] + mx * scale, cur[1] + mz * scale]);
      }
    }
    return out;
  }

  const acc = new Acc(b);
  /** The face on ring edge a -> b turned to face away from the ring's centroid, and the t of a plan point on it. */
  const faceAway = (ring: [number, number][], a: [number, number], c: [number, number]): Face => {
    let cx = 0, cz = 0;
    for (const p of ring) { cx += p[0] / ring.length; cz += p[1] / ring.length; }
    const f = faceOf(a as PlanPoint, c as PlanPoint);
    return f.n[0] * ((a[0] + c[0]) / 2 - cx) + f.n[1] * ((a[1] + c[1]) / 2 - cz) > 0 ? f : faceOf(c as PlanPoint, a as PlanPoint);
  };
  const tOf = (f: Face, p: [number, number]) => (p[0] - f.b[0]) * f.u[0] + (p[1] - f.b[1]) * f.u[1];
  /** Glazed openings between t0 and t1, one per mullion bay of about `bay` m, `pier` m of wall between them. */
  const glazing = (t0: number, t1: number, y0: number, y1: number, bay: number, depth: number, pier = 0.14, back: Op['back'] = 'glass', rev: Op['rev'] = 'frame'): Op[] => {
    const n = Math.max(1, Math.round((t1 - t0) / bay)), w = (t1 - t0) / n, out: Op[] = [];
    for (let k = 0; k < n; k++) out.push({t0: t0 + k * w + pier / 2, t1: t0 + (k + 1) * w - pier / 2, y0, y1, depth, back, rev});
    return out;
  };

  // ---- 1. Low 1-Storey Sculptural White Podium Pavilion on Full 13-Vertex BAG Ring (0..4.40 m) ----
  // Facade pass 2026-12-17 (lane halls): every podium edge is a cut wall; glazing cut where the panoramas show it.
  const fullShape = makeShape(fullRing);
  const nwCutP: [number, number] = [-21.48, 3.00], swCutP: [number, number] = [-14.90, 28.14];
  for (let i = 0; i < fullRing.length; i++) {
    const a = fullRing[i], c = fullRing[(i + 1) % fullRing.length];
    const f = faceAway(fullRing, a, c), L = f.L;
    let ops: Op[] = [];
    if (i === 0 || i === 9) ops = glazing(0.4, L - 0.4, 0.15, 4.05, 1.6, 0.3); // E corner and S corner: glass ground floor (w05-74, w02-164)
    else if (i === 11) {
      // E main entry under the V soffit (w03-75): a 13 m glass wall, revolving door at its left third
      const tc = tOf(f, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]);
      ops = glazing(tc - 6.6, tc + 6.6, 0.15, 4.05, 1.3, 0.3);
    } else if (i === 6) {
      // NW: the west pavilion beyond the tower is glass full height (w01-322, right); under the tower it is the white sloped plinth
      const tc = tOf(f, nwCutP), far = tOf(f, c) > tc ? [tc + 0.6, L - 0.5] : [0.5, tc - 0.6];
      ops = glazing(far[0], far[1], 0.15, 4.05, 1.5, 0.3);
    } else if (i === 8) {
      // S: glass ground floor east of the tower's west spine (w02-164); the pavilion part west of it inferred the same
      ops = glazing(0.5, L - 0.5, 0.15, 4.05, 1.5, 0.3);
    } else if (i === 7) {
      // W prow end (w04-254): white folded wall with a dark recessed passage at its north end
      const t1 = tOf(f, a) < L / 2 ? 2.6 : L - 7.6;
      ops = [{t0: t1, t1: t1 + 5.0, y0: 0.1, y1: 3.4, depth: 1.2, back: 'dark', rev: 'stone'}];
    }
    cutWall(acc, f, 0, 4.40, 'stone', ops);
    if (i === 11) {
      // revolving door drum, dark, standing in the glazing's recess
      const tc = tOf(f, [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]) - 2.6;
      bar(acc, 'dark', f, tc - 1.3, tc + 1.3, 0.0, 3.0, -0.3, 0.25);
      quad(acc, 'dark', f.P(tc + 1.3, 0.0, -0.3), f.P(tc - 1.3, 0.0, -0.3), f.P(tc - 1.3, 3.0, -0.3), f.P(tc + 1.3, 3.0, -0.3));
    }
  }
  add(upwardRoofPlane(fullShape, 4.40), 'slate');
  // Projecting crisp white folded-origami roof overhang around the low podium pavilion (4.40..4.88 m -> 48 cm clear!)
  add(closedPrism(makeShape(offsetRing(fullRing, 0.55)), 4.40, 4.88), 'stone');

  // ---- 2. Main 11-Storey Cantilevered Tower Footprint (Central/East ~950 m2, Stepped Back from West Podium!) ----
  // Follows exact BAG edges on NE/NW/S/E and cuts cleanly across the 3DBAG 45.7 m tower line on the west side.
  const nwCut: [number, number] = [-21.48, 3.00];  // on e6 (t=0.48), leaves west low podium open!
  const swCut: [number, number] = [-14.90, 28.14]; // on e8 (t=0.30), leaves west low podium open!
  const towerRing: [number, number][] = [
    fullRing[0],  // [9.989, -14.445]
    fullRing[1],  // [8.411, -19.954]
    fullRing[3],  // [2.49, -15.576]
    nwCut,        // [-21.48, 3.00]  -> clean 30.2 m straight NW waterfront tower facade!
    swCut,        // [-14.90, 28.14] -> 25.9 m sculptural white west shear spine!
    fullRing[9],  // [13.415, 20.193]
    fullRing[11], // [20.611, 18.127]
    fullRing[12], // [11.316, -15.465]
  ];
  const towerShape = makeShape(towerRing);
  add(upwardRoofPlane(towerShape, 49.40), 'slate');

  // ---- 3. Sculptural Flared White Boat-Prow Belly & Eleven White Blade Fins, all knife-edged wedges ----
  // w01-322 / w03-75: every blade is flat on top and tapers to a sharp edge, its underside sloping up from the wall; the
  // belly flares out the same way. Drawn as wedges (no vertical front), the tower ring inside, the offset ring outside.
  /** A triangle wound so its normal points along `want`. */
  const otri = (a: number[], b: number[], c: number[], want: number[]) => {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0) acc.tri('stone', a, b, c); else acc.tri('stone', a, c, b);
  };
  /** A wedge round the tower: flat top at yTop out to `reach`, underside from the wall at yWall to the tip at yTop. */
  const wedge = (reach: number, yWall: number, yTop: number) => {
    const out = offsetRing(towerRing, reach), n = towerRing.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = towerRing[i], c = towerRing[j], A = out[i], C = out[j];
      const fn = faceAway(towerRing, a, c).n, ox = fn[0], oz = fn[1];
      const top = [[a[0], yTop, a[1]], [c[0], yTop, c[1]], [C[0], yTop, C[1]], [A[0], yTop, A[1]]];
      otri(top[0], top[1], top[2], [0, 1, 0]); otri(top[0], top[2], top[3], [0, 1, 0]);
      const under = [[a[0], yWall, a[1]], [c[0], yWall, c[1]], [C[0], yTop, C[1]], [A[0], yTop, A[1]]];
      const want = [ox * 0.2, -1, oz * 0.2];
      otri(under[0], under[1], under[2], want); otri(under[0], under[2], under[3], want);
      // closed against the wall: the back faces into the tower
      const back = [[a[0], yWall, a[1]], [c[0], yWall, c[1]], [c[0], yTop, c[1]], [a[0], yTop, a[1]]], inn = [-ox, 0, -oz];
      otri(back[0], back[1], back[2], inn); otri(back[0], back[2], back[3], inn);
    }
  };
  // the belly: a lower flare over the mezzanine ribbon and an upper one over the angled prow ribbon
  wedge(1.50, 6.95, 8.20);
  wedge(1.50, 10.50, 11.45);
  for (let fl = 0; fl < 11; fl++) {
    const y0 = 14.40 + fl * 3.40;
    if (y0 + 0.56 <= 49.20) wedge(1.35, y0, y0 + 0.56);
  }
  // roof blade (49.40..49.95)
  wedge(1.35, 49.40, 49.95);

  // ---- 4. Tower walls cut with their ribbon glazing (dark wall between bays reads as the mullions) ----
  const storeys: [number, number][] = [];
  for (let fl = 0; fl < 11; fl++) { const y0 = 11.65 + fl * 3.40; if (y0 + 2.55 <= 49.2) storeys.push([y0, y0 + 2.55]); }
  for (let i = 0; i < towerRing.length; i++) {
    const a = towerRing[i], c = towerRing[(i + 1) % towerRing.length];
    const f = faceAway(towerRing, a, c), L = f.L;
    if (L < 5.0) { cutWall(acc, f, 4.40, 49.40, 'slate', []); continue; }
    const ops: Op[] = [];
    if (i === 3) {
      // W end (w04-254): recessed loggias with glass at the back and a rail, between white end returns
      for (const [y0, y1] of storeys) ops.push({t0: 1.6, t1: L - 1.6, y0, y1: y1 + 0.2, depth: 1.4, back: null, rev: 'stone'});
      ops.push(...glazing(1.6, L - 1.6, 8.35, 10.45, 2.2, 0.3));
      cutWall(acc, f, 4.40, 49.40, 'stone', ops);
      // the loggia's back wall: sliding glass doors with dark frames between them (w04-254)
      const sub: Face = {...f, L: L - 3.2, P: (t, y, o) => f.P(t + 1.6, y, o - 1.4)};
      for (const [y0, y1] of storeys) {
        cutWall(acc, sub, y0, y1 + 0.2, 'slate', glazing(0, L - 3.2, y0 + 0.1, y1, 2.3, 0.15, 0.12));
        bar(acc, 'frame', f, 1.6, L - 1.6, y0 + 0.95, y0 + 1.05, -0.9, -0.8);
        quad(acc, 'frame', f.P(L - 1.6, y0 + 0.95, -0.9), f.P(1.6, y0 + 0.95, -0.9), f.P(1.6, y0 + 1.05, -0.9), f.P(L - 1.6, y0 + 1.05, -0.9));
      }
      continue;
    }
    // ribbons run to within 0.5 m of the corners (w01-322)
    const margin = 0.50;
    // Edge 1 (7.3 m) = 2 bays + Edge 2 (30.2 m) = 8 bays -> 10 bays along the 322 deg NW tower front (w01-322)
    const bays = i === 2 ? 8 : i === 1 ? 2 : Math.max(1, Math.round((L - 2 * margin) / 3.8));
    const bw = (L - 2 * margin) / bays;
    // mezzanine ribbon (5.05..6.90) and prow-belly ribbon (8.35..10.45), then the eleven office storeys
    for (const [y0, y1] of [[5.05, 6.90], [8.35, 10.45], ...storeys] as [number, number][]) ops.push(...glazing(margin, L - margin, y0, y1, bw, 0.25, 0.3));
    cutWall(acc, f, 4.40, 49.40, 'slate', ops);
    // a mullion down the middle of each bay (w01-322: the ribbons run on ~1.5 m mullions)
    for (const o of ops) { const m = (o.t0 + o.t1) / 2; bar(acc, 'frame', f, m - 0.05, m + 0.05, o.y0, o.y1, -0.25, -0.15, {top: false, bottom: false}); }
  }
  acc.flush();
}
