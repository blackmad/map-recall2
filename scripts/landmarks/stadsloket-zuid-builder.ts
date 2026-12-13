import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './stadsloket-zuid-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Stadsloket Zuid (President Kennedylaan 923, 2008).
 * Native east/south metres from BAG pand 0363100012090647 (stadsloket-zuid-footprints.json).
 */
export function buildStadsloketZuid(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Exact 295-vertex BAG Footprint Shell (0..22.20 m pale architectural concrete, flat slate roof) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 22.20), 'concrete');
  add(upwardRoofPlane(fullShape, 22.20), 'slate');

  /**
   * Place the iconic 6-storey Stadsloket Zuid concrete waffle grid along a straight side (a -> q).
   * Note: the BAG ring already contains the 40 cm projecting piers, so we recess glazing behind the pier line
   * and add horizontal concrete floor-slab ledges + crisp vertical piers between bays.
   */
  function waffleFacade(
    a: [number, number],
    q: [number, number],
    nBays: number,
    margin: number,
    withCanopy = false,
  ) {
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const usable = len - margin * 2;
    const pitch = usable / nBays;
    const winW = pitch * 0.74;
    const pierW = pitch - winW;

    // Continuous concrete inner backing wall (front at +0.43, cleanly bridging all 40 cm BAG piers)
    const [bx, bz] = pt(len / 2, 0.18);
    box(bx, 0.0, bz, len - 2.00, 22.05, 0.50, 'concrete', ang);

    // Projecting vertical concrete waffle piers (front at +0.82 -> 28 cm proud of glass -> bold waffle, 0 poke!)
    for (let i = 0; i <= nBays; i++) {
      const pu = margin + i * pitch;
      const [px, pz] = pt(pu, 0.58);
      box(px, 0.0, pz, pierW * 0.90, 22.02, 0.48, 'concrete', ang);
    }

    // Horizontal projecting concrete floor-slab ledges (front at +0.72 -> 10 cm behind piers -> 0 zfight!)
    for (const ly of [3.45, 7.05, 10.65, 14.25, 17.85, 21.45]) {
      const [lx, lz] = pt(len / 2, 0.52);
      box(lx, ly, lz, len - 1.40, 0.56, 0.40, 'concrete', ang);
    }

    // Recessed square glazing in every bay across all 6 storeys (embedded +0.34..+0.54 -> 42 cm deep inside waffle!)
    for (let i = 0; i < nBays; i++) {
      const u = margin + (i + 0.5) * pitch;
      const [gx, gz] = pt(u, 0.44);
      for (let fl = 0; fl < 6; fl++) {
        const y0 = fl === 0 ? 0.10 : 3.45 + (fl - 1) * 3.60 + 0.62;
        const h = fl === 0 ? 3.25 : 2.90;
        box(gx, y0, gz, winW, h, 0.20, 'glass', ang);
        // Low horizontal silver-white ventilation transom near bottom of upper windows (+0.63, 9 cm clear of glass)
        if (fl > 0) {
          const [mx, mz] = pt(u, 0.59);
          box(mx, y0 + 0.38, mz, winW - 0.08, 0.08, 0.08, 'stone', ang);
        }
      }
    }

    if (withCanopy) {
      // Central projecting Stadsloket entrance canopy on President Kennedylaan (w03-5.jpg)
      const [cx, cz] = pt(len / 2, 1.35);
      box(cx, 3.20, cz, pitch * 4.0, 0.42, 1.50, 'stone', ang);
    }
  }

  // Four main facades of the 44.4 m x 97.3 m rectangular plan:
  // N Main Entrance Front (President Kennedylaan, w03-5, 44.4 m, 11 bays + canopy)
  waffleFacade([25.06, -45.958], [-19.188, -49.623], 11, 1.6, true);
  // W Front (w04-275, 97.3 m, 24 bays; outward to clear BAG west-wall bow & piers)
  waffleFacade([-19.85, -49.623], [-27.83, 47.318], 24, 1.8);
  // S Front (w02-185, 44.4 m, 11 bays)
  waffleFacade([-27.17, 47.318], [17.073, 50.971], 11, 1.6);
  // E Front (w01-95, 97.3 m, 24 bays; +0.42 m outward to clear subtle BAG east-wall bow)
  waffleFacade([17.49, 50.971], [25.48, -45.958], 24, 1.8);
}
