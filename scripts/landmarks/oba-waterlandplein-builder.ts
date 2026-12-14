import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-waterlandplein-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * OBA Waterlandplein (Waterlandplein 302, 2013 mixed-use library, shopping podium & residential towers).
 * Native east/south metres from BAG pand 0363100012239985 (oba-waterlandplein-footprints.json).
 */
export function buildObaWaterlandplein(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Exact 5-vertex BAG Footprint Podium (0..9.80 m dark-brown brick podium, flat slate roof) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 9.80), 'brick');
  add(upwardRoofPlane(fullShape, 9.80), 'slate');
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], q = ring[i + 1];
    const l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    if (l < 0.8) continue;
    box((a[0] + q[0]) / 2, 9.68, (a[1] + q[1]) / 2, l + 0.12, 0.22, 0.34, 'stone', Math.atan2(-(q[1] - a[1]) / l, (q[0] - a[0]) / l));
  }

  // Main NNW Waterlandplein front (e1: (29.188,-46.036) -> (-44.719,-13.27), len = 80.84 m, brg 336 deg)
  const A: [number, number] = [29.188, -46.036];
  const Q: [number, number] = [-44.719, -13.27];
  const dx = Q[0] - A[0], dz = Q[1] - A[1], len = Math.hypot(dx, dz); // 80.84 m
  const ux = dx / len, uz = dz / len;
  const nx = -uz, nz = ux; // outward NNW 336 deg
  const ang = Math.atan2(nx, nz);
  const pt = (u: number, out = 0): [number, number] => [A[0] + ux * u + nx * out, A[1] + uz * u + nz * out];

  // ---- 2. Stepped 6-Storey Dark-Brown & Ochre Brick Residential Slab (y = 9.80..26.50 m) ----
  {
    const slabW = 46.0, slabD = 22.0;
    const uMid = 26.0, outFront = -4.0, outBack = -4.0 - slabD; // outFront=-4, outBack=-26
    const uLeft = uMid - slabW / 2, uRight = uMid + slabW / 2; // 3.0..49.0
    const [sx, sz] = pt(uMid, (outFront + outBack) / 2);
    box(sx, 9.80, sz, slabW, 16.70, slabD, 'brick', ang);

    // Warm ochre upper accent wing on the right half of the slab (starts cleanly below fl=3 at 19.90 -> 0 pierce!)
    const [ox, oz] = pt(37.6, (outFront + outBack) / 2);
    box(ox, 19.90, oz, 23.2, 6.80, slabD + 0.24, 'ochre', ang);

    // Crisp roof coping seated cleanly on both brick (26.50) & ochre (26.70) tops + elevator penthouse
    box(sx, 26.50, sz, slabW + 0.64, 0.46, slabD + 0.64, 'stone', ang);
    const [phx, phz] = pt(16.0, -15.0);
    box(phx, 26.96, phz, 8.5, 2.20, 6.5, 'slate', ang);

    // 5 storeys of paired residential windows, horizontal white brick bands & balconies on ALL 4 SIDES!
    for (let fl = 0; fl < 5; fl++) {
      const y0 = 11.2 + fl * 3.0;
      // NNW front & SSE back horizontal white brick stringcourses embedded cleanly into slab wall (0 detached!)
      const [fx, fz] = pt(uMid, outFront + 0.06);
      box(fx, y0 - 0.36, fz, slabW + 0.44, 0.28, 0.44, 'stone', ang);
      const [bx, bz] = pt(uMid, outBack - 0.06);
      box(bx, y0 - 0.36, bz, slabW + 0.44, 0.28, 0.44, 'stone', ang);

      // 10 paired windows on NNW front AND 10 on SSE courtyard back
      for (let i = 0; i < 10; i++) {
        const u = uLeft + 1.6 + (i + 0.5) * ((slabW - 3.2) / 10);
        const onOchre = fl >= 3 && u >= 26.0;
        const [gx, gz] = pt(u, onOchre ? outFront + 0.12 : outFront);
        box(gx, y0, gz, 2.75, 1.85, 0.24, 'glass', ang);
        if (u > 33) {
          const [fx1, fz1] = pt(u, (onOchre ? outFront + 0.12 : outFront) + 0.13);
          box(fx1, y0 + 0.04, fz1, 0.08, 1.76, 0.06, 'frame', ang);
          box(fx1, y0 + 1.15, fz1, 2.55, 0.06, 0.06, 'frame', ang);
        }
        const [gx2, gz2] = pt(u, onOchre ? outBack - 0.12 : outBack);
        box(gx2, y0, gz2, 2.75, 1.85, 0.24, 'glass', ang);
        if (u > 34.0) {
          const [fx2, fz2] = pt(u, (onOchre ? outBack - 0.12 : outBack) - 0.13);
          box(fx2, y0 + 0.04, fz2, 0.08, 1.76, 0.06, 'frame', ang);
          box(fx2, y0 + 1.15, fz2, 2.55, 0.06, 0.06, 'frame', ang);
        }
        // Projecting balconies on alternating bays along the courtyard back (clear of the corner tower at u=9..31)
        if (u > 32.0 && (i + fl) % 2 === 0) {
          const [balX, balZ] = pt(u, outBack - 0.62);
          box(balX, y0 - 0.12, balZ, 2.9, 0.18, 1.05, 'stone', ang);
          const [rlX, rlZ] = pt(u, outBack - 1.10);
          box(rlX, y0 + 0.06, rlZ, 2.9, 0.85, 0.08, 'slate', ang);
        }
      }

      // ENE (uLeft) & WSW (uRight) end walls: 4 residential windows + white bands + projecting balconies!
      const [exBand, ezBand] = pt(uLeft - 0.04, (outFront + outBack) / 2);
      box(exBand, y0 - 0.36, ezBand, 0.40, 0.28, slabD + 0.20, 'stone', ang);
      const [wxBand, wzBand] = pt(uRight + 0.14, (outFront + outBack) / 2);
      box(wxBand, y0 - 0.36, wzBand, 0.48, 0.28, slabD + 0.36, 'stone', ang);
      for (let j = 0; j < 4; j++) {
        const v = outFront - 2.2 - (j + 0.5) * ((slabD - 4.4) / 4);
        const [ex, ez] = pt(uLeft, v);
        box(ex, y0, ez, 0.24, 1.85, 2.80, 'glass', ang);
        const [wx, wz] = pt(fl >= 3 ? uRight + 0.20 : uRight, v);
        box(wx, y0, wz, 0.24, 1.85, 2.80, 'glass', ang);
        if (j === 1 || j === 2) {
          const [ebX, ebZ] = pt(uLeft - 0.62, v);
          box(ebX, y0 - 0.12, ebZ, 1.05, 0.18, 3.0, 'stone', ang);
          const [erX, erZ] = pt(uLeft - 1.10, v);
          box(erX, y0 + 0.06, erZ, 0.08, 0.85, 3.0, 'slate', ang);
        }
      }
    }

    // ---- 3. High Corner Residential Tower (y = 9.80..48.00 m on SE podium, full banding, balconies & crown) ----
    const tU = 20.0, tOut = -38.0, tSize = 22.0;
    const [tx, tz] = pt(tU, tOut);
    box(tx, 9.80, tz, tSize, 38.20, tSize, 'brick', ang);
    // Crisp stone crown cornice + stepped mechanical penthouse (48.00..50.60 m)
    box(tx, 48.00, tz, tSize + 0.70, 0.55, tSize + 0.70, 'stone', ang);
    box(tx, 48.55, tz, 11.5, 2.05, 11.5, 'slate', ang);

    for (let fl = 0; fl < 11; fl++) {
      const y0 = 12.0 + fl * 3.2;
      // Continuous horizontal white stone stringcourse strips on all 4 tower sides (embedded into wall -> 0 detached!)
      const [tfx, tfz] = pt(tU, -27.0 + 0.04);
      box(tfx, y0 - 0.38, tfz, tSize + 0.24, 0.26, 0.28, 'stone', ang);
      const [tbx, tbz] = pt(tU, -49.0 - 0.04);
      box(tbx, y0 - 0.38, tbz, tSize + 0.24, 0.26, 0.28, 'stone', ang);
      const [tex, tez] = pt(9.0 - 0.04, tOut);
      box(tex, y0 - 0.38, tez, 0.28, 0.26, tSize - 0.10, 'stone', ang);
      const [twx, twz] = pt(31.0 + 0.04, tOut);
      box(twx, y0 - 0.38, twz, 0.28, 0.26, tSize - 0.10, 'stone', ang);
      for (let i = 0; i < 4; i++) {
        const u = 11.0 + (i + 0.5) * 4.5;
        const [gx, gz] = pt(u, -27.0);
        box(gx, y0, gz, 2.6, 1.9, 0.24, 'glass', ang);
        const [gx2, gz2] = pt(u, -49.0);
        box(gx2, y0, gz2, 2.6, 1.9, 0.24, 'glass', ang);
        // ENE & WSW faces of corner tower
        const vSide = -29.0 - (i + 0.5) * 4.5;
        const [ex, ez] = pt(9.0, vSide);
        box(ex, y0, ez, 0.24, 1.9, 2.6, 'glass', ang);
        const [wx, wz] = pt(31.0, vSide);
        box(wx, y0, wz, 0.24, 1.9, 2.6, 'glass', ang);
      }
      // Corner projecting residential balconies on alternating floors (ENE & SSE sides, clear of slab)
      if (fl % 2 === 1) {
        const [b1x, b1z] = pt(15.5, -49.65);
        box(b1x, y0 - 0.10, b1z, 4.4, 0.18, 1.10, 'stone', ang);
        const [r1x, r1z] = pt(15.5, -50.14);
        box(r1x, y0 + 0.08, r1z, 4.4, 0.85, 0.08, 'slate', ang);
        const [b2x, b2z] = pt(8.35, -38.0);
        box(b2x, y0 - 0.10, b2z, 1.10, 0.18, 4.4, 'stone', ang);
        const [r2x, r2z] = pt(7.86, -38.0);
        box(r2x, y0 + 0.08, r2z, 0.08, 0.85, 4.4, 'slate', ang);
      }
    }

    // ---- 4. Landscaped Podium Roof Courtyard Deck (West/South Terrace) ----
    const [gx1, gz1] = pt(58.0, -16.0);
    box(gx1, 9.80, gz1, 14.0, 0.35, 16.0, 'green', ang);
    const [gx2, gz2] = pt(46.0, -37.0);
    box(gx2, 9.80, gz2, 16.0, 0.35, 14.0, 'green', ang);
  }

  // ---- 5. Podium Facades (All 5 Pentagon Sides: 2-Storey Commercial & OBA Library Glazing + Coping + Pilasters) ----
  const edges: [[number, number], [number, number], number][] = [
    [[29.188, -46.036], [-44.719, -13.27], 12], // e1 NNW 80.8 m (w01-336!)
    [[57.211, 17.212], [29.188, -46.036], 10],  // e0 ENE 69.2 m
    [[-44.719, -13.27], [-53.642, 4.827], 3],   // e2 WNW 20.2 m
    [[-53.642, 4.827], [11.964, 37.266], 11],   // e3 SSW 73.2 m
    [[11.964, 37.266], [57.211, 17.212], 7],    // e4 SSE 49.5 m
  ];
  for (const [a, q, n] of edges) {
    const l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    const ux2 = (q[0] - a[0]) / l, uz2 = (q[1] - a[1]) / l;
    const nx2 = -uz2, nz2 = ux2;
    const ang2 = Math.atan2(nx2, nz2);
    const pt2 = (u: number, out = 0): [number, number] => [a[0] + ux2 * u + nx2 * out, a[1] + uz2 * u + nz2 * out];

    const pitch = (l - 3.6) / n;
    const winW = pitch * 0.78;
    for (let i = 0; i < n; i++) {
      const u = 1.8 + (i + 0.5) * pitch;
      const [gx, gz] = pt2(u, 0.0);
      // Ground-floor shopfront (y = 0.05..3.55 m) & 1st-floor library/health-centre band (y = 4.30..7.25 m)
      box(gx, 0.05, gz, winW, 3.50, 0.20, 'glass', ang2);
      box(gx, 4.30, gz, winW, 2.95, 0.20, 'glass', ang2);
      // Slim center mullion clear of glazing (+0.20)
      const [mx, mz] = pt2(u, 0.20);
      box(mx, 0.05, mz, 0.10, 3.50, 0.08, 'frame', ang2);
      box(mx, 4.30, mz, 0.10, 2.95, 0.08, 'frame', ang2);
    }
    // Crisp dark horizontal canopy band between ground & 1st floor (+0.22 front)
    const [cx, cz] = pt2(l / 2, 0.12);
    box(cx, 3.68, cz, l - 1.6, 0.44, 0.24, 'slate', ang2);
    // Crisp podium parapet coping along top edge (y = 9.80..10.22 -> 42 cm clear!)
    const [px, pz] = pt2(l / 2, 0.08);
    box(px, 9.80, pz, l - 0.2, 0.42, 0.36, 'stone', ang2);
  }
}
