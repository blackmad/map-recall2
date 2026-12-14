import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-banne-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * OBA Banne / Banne Centrum (Bezaanjachtplein 249, 2013).
 * Native east/south metres from BAG pand 0363100012239467 (oba-banne-footprints.json).
 */
export function buildObaBanne(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Exact 4-vertex BAG Footprint Shell (0..8.20 m pale-yellow brick, flat slate roof) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 8.20), 'brick');
  add(upwardRoofPlane(fullShape, 8.20), 'slate');
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], q = ring[i + 1];
    const l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    if (l < 0.5) continue;
    box((a[0] + q[0]) / 2, 8.06, (a[1] + q[1]) / 2, l + 0.12, 0.22, 0.30, 'stone', Math.atan2(-(q[1] - a[1]) / l, (q[0] - a[0]) / l));
  }

  // ---- 2. Main SE Plaza Curtain Wall (e2: (-3.215,16.263) -> (14.714,-7.667), len = 29.91 m, w01-127.jpg) ----
  {
    const a: [number, number] = [-3.215, 16.263];
    const q: [number, number] = [14.714, -7.667];
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz); // 29.91 m
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux; // outward SE 127 deg
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const span = len - 1.6; // 28.31 m
    const nBays = 14;
    const step = span / nBays;
    const u0 = 0.8;

    // Continuous double-height glass curtain wall (y = 0.15..7.90 m, embedded -0.10..+0.10)
    const [gx, gz] = pt(len / 2, 0.0);
    box(gx, 0.15, gz, span, 7.75, 0.20, 'glass', ang);
    // Horizontal mid-height white steel transom (+0.20 front, 10 cm clear of glass -> 0 zfight-near!)
    const [tx, tz] = pt(len / 2, 0.14);
    box(tx, 3.85, tz, span + 0.16, 0.34, 0.12, 'stone', ang);
    // Top roof fascia trim (+0.20 front, seated cleanly below 8.20 roof plane)
    box(tx, 7.86, tz, span + 0.30, 0.26, 0.14, 'stone', ang);
    // 15 crisp projecting white vertical structural mullions (+0.28 front, 8 cm proud of transom -> 0 zfight!)
    for (let i = 0; i <= nBays; i++) {
      const [mx, mz] = pt(u0 + i * step, 0.21);
      box(mx, 0.10, mz, 0.38, 7.98, 0.14, 'stone', ang);
    }
  }

  // ---- 3. SW & NE Short End Facades (e1: 14.35 m w02-217.jpg & e3: 14.36 m) ----
  for (const [a, q, isSW] of [
    [[-14.711, 7.679], [-3.215, 16.263], true],
    [[14.714, -7.667], [3.213, -16.274], false],
  ] as [[number, number], [number, number], boolean][]) {
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    // 4 pale-yellow brick bays with glazed ground shopfronts + blue top transoms (w02-217.jpg)
    const pitch = (len - 1.8) / 4;
    for (let i = 0; i < 4; i++) {
      const u = 0.9 + (i + 0.5) * pitch;
      const bw = pitch * 0.66;
      const [gx, gz] = pt(u, 0.0);
      box(gx, 0.10, gz, bw, 3.30, 0.20, 'glass', ang);
      if (isSW) {
        const [bx, bz] = pt(u, 0.15);
        box(bx, 2.75, bz, bw - 0.04, 0.62, 0.08, 'blue', ang);
      }
      box(gx, 4.40, gz, bw, 2.80, 0.20, 'glass', ang);
      // Proud stone frame mullions, transoms and sills (+0.14 clear of glass)
      const [fx, fz] = pt(u, 0.14);
      box(fx, 4.40, fz, 0.08, 2.80, 0.06, 'stone', ang);
      box(fx, 5.75, fz, bw, 0.07, 0.06, 'stone', ang);
      box(fx, 4.38, fz, bw + 0.08, 0.09, 0.10, 'stone', ang);
      if (!isSW) box(fx, 0.10, fz, 0.08, 3.30, 0.06, 'stone', ang);
    }
  }
}
