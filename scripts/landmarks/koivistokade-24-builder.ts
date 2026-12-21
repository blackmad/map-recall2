import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './koivistokade-24-footprints.json';
import {upwardRoofPlane} from './house-geometry';
import {Acc, blockLetters, inside, type C} from './tier-kit';
import {bar, cutWall, faceOf, frameOfFace, quad, type Face, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

/**
 * Koivistokade 24-34 (OSCAR Offices / VUE Cinema Houthavens — 2024/2025 terraced office complex).
 * Native east/south metres from BAG pand 0363100012254404 (koivistokade-24-footprints.json).
 *
 * Facade pass 2026-12-17 (lane halls), from the 2025 panoramas w04-344 .. w08-303:
 *  - every wall is a cut wall (block-massing-kit) in dark rust-brown: shopfront bays with a transom on the ground floor,
 *    tall French windows with a transom between brown piers on the three upper floors (w07-344, w08-303);
 *  - pale-concrete balcony decks wrap the building at 4.15, 7.80 and 11.45 m with a rail and balusters on the upper two
 *    (w06-255, w08-303), drawn edge by edge so the decks can stop where the photos show none;
 *  - the OSCAR OFFICES corner pavilion (edge 11, w05-344) is a grey-framed curtain wall over a glazed ground floor, with
 *    no decks across its upper floors, and OSCAR OFFICES in letters on the deck fascia beside it (w05-344, w07-344);
 *  - the VUE cinema entrance (edge 67, w04-344): a two-storey recessed glass lobby behind two concrete columns under a
 *    concrete canopy, the cinema's pale ribbed wall above it, the glass lift shaft beside it, and the cinema volume on the
 *    roof clad in vertical ribs.
 */
export function buildKoivistokade24(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.facadeRing as [number, number][];
  const acc = new Acc(b);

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
        const dot = Math.max(0.70, mx * n2x + mz * n2z);
        const scale = Math.min(1.30, 1 / dot) * dist;
        out.push([cur[0] + mx * scale, cur[1] + mz * scale]);
      }
    }
    return out;
  }

  /** Outward face of ring edge i (a point just off its middle lies outside the ring). */
  const faces: Face[] = ring.map((a, i) => {
    const c = ring[(i + 1) % ring.length], f = faceOf(a as PlanPoint, c as PlanPoint);
    const m: PlanPoint = [(a[0] + c[0]) / 2 + f.n[0] * 0.05, (a[1] + c[1]) / 2 + f.n[1] * 0.05];
    return inside(m, ring as PlanPoint[]) ? faceOf(c as PlanPoint, a as PlanPoint) : f;
  });
  const tOf = (f: Face, p: [number, number]) => (p[0] - f.b[0]) * f.u[0] + (p[1] - f.b[1]) * f.u[1];
  /** Openings between t0 and t1, one per bay of about `bay` m with `pier` m of wall between them. */
  const bays = (t0: number, t1: number, y0: number, y1: number, bay: number, pier: number, depth: number, rev: C): Op[] => {
    if (t1 - t0 < pier + 0.6) return [];
    const n = Math.max(1, Math.round((t1 - t0) / bay)), w = (t1 - t0) / n, out: Op[] = [];
    for (let k = 0; k < n; k++) out.push({t0: t0 + k * w + pier / 2, t1: t0 + (k + 1) * w - pier / 2, y0, y1, depth, back: 'glass', rev});
    return out;
  };
  /** A closed box on a face: t0..t1, y0..y1, o0..o1 (o outward). */
  const block = (c: C, f: Face, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) => {
    bar(acc, c, f, t0, t1, y0, y1, o0, o1);
    quad(acc, c, f.P(t1, y0, o0), f.P(t0, y0, o0), f.P(t0, y1, o0), f.P(t1, y1, o0));
  };

  const PAVILION = 11, CINEMA = 67, LETTERS = 12;
  const DECKS = [4.15, 7.80, 11.45], DECK_T = 0.44, REACH = 0.85;
  const UPPER: [number, number][] = [[4.59, 7.80], [8.24, 11.45], [11.89, 15.80]];

  // ---- 1. Walls with their openings ----
  for (let i = 0; i < ring.length; i++) {
    const f = faces[i], L = f.L;
    if (L < 0.05) continue;
    const ops: Op[] = [];
    const m = L >= 8 ? 0.6 : 0.25;
    if (i === PAVILION) {
      // ground floor: glass with two pairs of doors; above the first deck a curtain wall of 1.75 m panes on grey frames
      ops.push(...bays(m, L - m, 0.15, 3.95, 1.75, 0.14, 0.2, 'frame'));
      for (const [y0, y1] of [[4.70, 7.95], [8.05, 11.65], [11.75, 15.60]]) ops.push(...bays(m, L - m, y0, y1, 1.75, 0.12, 0.15, 'frame'));
      cutWall(acc, f, 0, 15.80, 'slate', ops);
      for (const o of ops) if (o.y0 < 4) bar(acc, 'dark', f, o.t0, o.t1, 3.0, 3.08, -0.2, -0.12);
      continue;
    }
    if (i === CINEMA) {
      // VUE entrance (w04-344): two-storey recessed glass lobby from 3.2 m off the corner to the far end, behind concrete columns
      const t67 = tOf(f, ring[67]), near = t67 < L / 2;
      const l0 = near ? 3.2 : 0.8, l1 = near ? L - 0.8 : L - 3.2;
      ops.push({t0: l0, t1: l1, y0: 0.3, y1: 7.6, depth: 2.4, back: 'glass', rev: 'concrete'});
      cutWall(acc, f, 0, 15.80, 'stone', ops);
      // above the lobby the cinema's own wall: pale, clad in vertical ribs (w04-344), no office windows
      const nr = Math.round((l1 - l0) / 0.9);
      for (let k = 0; k <= nr; k++) { const t = l0 + (l1 - l0) * k / nr; block('stone', f, Math.max(0.05, t - 0.06), Math.min(L - 0.05, t + 0.06), 8.5, 15.6, 0, 0.12); }
      // lobby mullions and a transom at the first-floor line, inside the recess
      const n = Math.round((l1 - l0) / 1.6);
      for (let k = 1; k < n; k++) { const t = l0 + (l1 - l0) * k / n; bar(acc, 'dark', f, t - 0.05, t + 0.05, 0.3, 7.6, -2.4, -2.3, {top: false, bottom: false}); }
      bar(acc, 'dark', f, l0, l1, 4.0, 4.1, -2.4, -2.3);
      for (const t of [l0 + (l1 - l0) * 0.3, l0 + (l1 - l0) * 0.75]) block('concrete', f, t - 0.3, t + 0.3, 0.0, 7.6, -1.6, -1.0);
      // the glass lift shaft standing proud beside the lobby (w04-344, w06-255)
      const ts = near ? 1.6 : L - 1.6;
      block('glass', f, ts - 1.2, ts + 1.2, 0, 18.45, 0.3, 2.5);
      for (let y = 0; y <= 18.6; y += 3.1) block('frame', f, ts - 1.3, ts + 1.3, Math.min(y, 18.45), Math.min(y, 18.45) + 0.15, 0.2, 2.6);
      for (const dt of [-1.3, 1.15]) block('frame', f, ts + dt, ts + dt + 0.15, 0, 18.6, 2.5, 2.72);
      continue;
    }
    // ground floor shopfronts (w07-344, w08-303)
    const g = bays(m, L - m, 0.15, 3.95, 3.4, 0.45, 0.35, 'brick');
    ops.push(...g);
    // upper floors: tall French windows between brown piers (7 bays on the 34 m WSW front, koivistokade-24-elevations.json)
    const up: Op[] = [];
    for (const [y0] of UPPER) up.push(...bays(m, L - m, y0 + 0.12, y0 + 2.95, i === 0 ? 4.6 : 2.3, 0.5, 0.25, 'brick'));
    ops.push(...up);
    cutWall(acc, f, 0, 15.80, 'brick', ops);
    for (const o of g) bar(acc, 'dark', f, o.t0, o.t1, 3.0, 3.08, -0.35, -0.27);
    for (const o of up) {
      bar(acc, 'dark', f, o.t0, o.t1, o.y0 + 2.2, o.y0 + 2.28, -0.25, -0.17);
      if (o.t1 - o.t0 > 2.4) { const tm = (o.t0 + o.t1) / 2; bar(acc, 'dark', f, tm - 0.05, tm + 0.05, o.y0, o.y1, -0.25, -0.17, {top: false, bottom: false}); }
    }
  }
  add(upwardRoofPlane(makeShape(ring), 15.80), 'concrete');

  // ---- 2. Balcony decks, edge by edge, with rails and balusters on the upper two ----
  const deckRing = offsetRing(ring, REACH);
  const P3 = (p: [number, number], y: number) => [p[0], y, p[1]];
  /** A quad wound so its normal points along `want`. */
  const oquad = (q: number[][], want: number[]) => {
    const e1 = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], e2 = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0) { acc.tri('stone', q[0], q[1], q[2]); acc.tri('stone', q[0], q[2], q[3]); }
    else { acc.tri('stone', q[0], q[2], q[1]); acc.tri('stone', q[0], q[3], q[2]); }
  };
  for (const [k, y0] of DECKS.entries()) {
    const y1 = y0 + DECK_T;
    const skip = (i: number) => (i === PAVILION && k > 0) || (i === CINEMA && k !== 1);
    for (let i = 0; i < ring.length; i++) {
      if (skip(i)) continue;
      const j = (i + 1) % ring.length, a = ring[i], c = ring[j], A = deckRing[i], Cc = deckRing[j];
      const f = faces[i], out = [f.n[0], 0, f.n[1]];
      oquad([P3(a, y1), P3(c, y1), P3(Cc, y1), P3(A, y1)], [0, 1, 0]);
      oquad([P3(a, y0), P3(c, y0), P3(Cc, y0), P3(A, y0)], [0, -1, 0]);
      oquad([P3(A, y0), P3(Cc, y0), P3(Cc, y1), P3(A, y1)], out);
      oquad([P3(a, y0), P3(c, y0), P3(c, y1), P3(a, y1)], [-out[0], 0, -out[2]]);
      // end caps where the next or previous edge has no deck at this level
      const prev = (i - 1 + ring.length) % ring.length;
      if (skip(j)) oquad([P3(c, y0), P3(Cc, y0), P3(Cc, y1), P3(c, y1)], [f.u[0] * Math.sign(tOf(f, c) - tOf(f, a)), 0, f.u[1] * Math.sign(tOf(f, c) - tOf(f, a))]);
      if (skip(prev)) oquad([P3(a, y0), P3(A, y0), P3(A, y1), P3(a, y1)], [f.u[0] * Math.sign(tOf(f, a) - tOf(f, c)), 0, f.u[1] * Math.sign(tOf(f, a) - tOf(f, c))]);
      if (k === 0 || f.L < 0.6 || i === CINEMA) continue;
      // rail and balusters at the deck edge (metal, dark)
      const ta = Math.min(tOf(f, a), tOf(f, c)), tb = Math.max(tOf(f, a), tOf(f, c));
      const o0 = REACH - 0.12, o1 = REACH - 0.06;
      block('bronze', f, ta + 0.05, tb - 0.05, y1 + 0.95, y1 + 1.0, o0, o1);
      const nb = Math.max(1, Math.round((tb - ta) / 1.5));
      for (let q = 0; q <= nb; q++) { const t = Math.min(tb - 0.1, Math.max(ta + 0.05, ta + (tb - ta) * q / nb - 0.025)); block('bronze', f, t, t + 0.05, y1, y1 + 0.95, o0, o1); }
    }
  }
  // Overhanging pale-concrete roof canopy (15.80..16.32) with the curved roof edge over the OSCAR OFFICES pavilion (w05-344)
  {
    const canopyRing = offsetRing(ring, 1.10);
    const pavN = faces[PAVILION].n;
    const pA = canopyRing[PAVILION], pB = canopyRing[(PAVILION + 1) % canopyRing.length];
    const curvedCanopy: [number, number][] = [];
    const arcPts: [number, number][] = [];
    const N_ARC = 12, BOW = 1.35;
    for (let i = 0; i < canopyRing.length; i++) {
      curvedCanopy.push(canopyRing[i]);
      if (i === PAVILION) {
        arcPts.push(pA);
        for (let k = 1; k < N_ARC; k++) {
          const u = k / N_ARC;
          const bow = BOW * Math.sin(Math.PI * u);
          const pt: [number, number] = [pA[0] + (pB[0] - pA[0]) * u + pavN[0] * bow, pA[1] + (pB[1] - pA[1]) * u + pavN[1] * bow];
          curvedCanopy.push(pt);
          arcPts.push(pt);
        }
        arcPts.push(pB);
      }
    }
    add(closedPrism(makeShape(curvedCanopy), 15.80, 16.32), 'stone');
    // Second stepped curved roof rim over the pavilion (w05-344: thin upper canopy over a recessed dark band)
    const pavBackA = ring[PAVILION], pavBackB = ring[(PAVILION + 1) % ring.length];
    const insetArc = arcPts.map(([x, z]): [number, number] => [x - pavN[0] * 0.35, z - pavN[1] * 0.35]);
    const bandRing: [number, number][] = [...insetArc, pavBackB, pavBackA];
    const upperRim: [number, number][] = [...arcPts, pavBackB, pavBackA];
    add(closedPrism(makeShape(bandRing), 16.32, 16.72), 'slate');
    add(closedPrism(makeShape(upperRim), 16.72, 17.04), 'stone');
  }

  // ---- 3. OSCAR OFFICES on the first deck's fascia beside the pavilion (w05-344, w07-344) ----
  {
    const f = faces[LETTERS];
    const fr = frameOfFace(f);
    blockLetters(acc, fr, 'OSCAR OFFICES', f.L / 2, 4.20, REACH + 0.06, 0.08, 0.045, 'slate');
  }

  // ---- 4. Rooftop cinema volume clad in vertical ribs (w04-344) ----
  {
    const a = ring[0], c = ring[1];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    const ang = Math.atan2(-dz / len, dx / len);
    box(11.0, 16.32, 18.0, 26.0, 2.60, 22.0, 'concrete', ang);
    // its four faces as faces of a local rectangle, ribs every 1.2 m
    const ux = Math.cos(ang), uz = -Math.sin(ang), nx = Math.sin(ang), nz = Math.cos(ang);
    const pt = (u: number, v: number): PlanPoint => [11.0 + ux * u + nx * v, 18.0 + uz * u + nz * v];
    const corners: PlanPoint[] = [pt(-13, -11), pt(13, -11), pt(13, 11), pt(-13, 11)];
    for (let k = 0; k < 4; k++) {
      const p = corners[k], q = corners[(k + 1) % 4];
      let f = faceOf(p, q);
      const mid: PlanPoint = [(p[0] + q[0]) / 2 + f.n[0], (p[1] + q[1]) / 2 + f.n[1]];
      if (Math.hypot(mid[0] - 11.0, mid[1] - 18.0) < Math.hypot((p[0] + q[0]) / 2 - 11.0, (p[1] + q[1]) / 2 - 18.0)) f = faceOf(q, p);
      const n = Math.round(f.L / 1.2);
      for (let r = 1; r < n; r++) { const t = f.L * r / n; block('stone', f, t - 0.08, t + 0.08, 16.42, 18.82, 0, 0.14); }
    }
  }
  acc.flush();
}
