import * as T from 'three';
import type { BuildingTools } from './cultural-builders';
import data from './de-ceuvel-footprints.json';
import type { Colour } from './houseboat-kit';

/**
 * De Ceuvel, Korte Papaverweg 4 (Buiksloterham): seventeen old houseboats craned onto polluted former shipyard land in 2014
 * and fitted out as workshops, offices and a cafe, joined by a timber boardwalk among phytoremediating willows.
 *
 * Every boat stands on its own BAG pand outline (`de-ceuvel-footprints.json`), so the ensemble replaces exactly the boxes the
 * building tiles draw there. Plan and roof kind per boat from the PDOK 2026 aerial photo; the boats are hidden behind willows
 * from every street panorama (Korte Papaverweg 2025-09-16 shows the entrance arch and the cafe end only), so walls follow
 * the common type: black steel hull about 1.2 m high, timber-clad cabin with a band of windows, flat roof.
 */
type Boat = (typeof data.boats)[number];

/** Minimum-area rectangle of a ring: centre, axis angle (radians, of the long side, from +x), length and width. */
export function minRect(ring: number[][]): { cx: number; cz: number; ang: number; length: number; width: number } {
  let best = { cx: 0, cz: 0, ang: 0, length: 0, width: 0, area: Infinity };
  for (let deg = 0; deg < 180; deg += 0.5) {
    const a = (deg * Math.PI) / 180;
    const ux = Math.cos(a);
    const uz = Math.sin(a);
    let s0 = Infinity;
    let s1 = -Infinity;
    let t0 = Infinity;
    let t1 = -Infinity;
    for (const [x, z] of ring) {
      const s = x * ux + z * uz;
      const t = -x * uz + z * ux;
      s0 = Math.min(s0, s);
      s1 = Math.max(s1, s);
      t0 = Math.min(t0, t);
      t1 = Math.max(t1, t);
    }
    const area = (s1 - s0) * (t1 - t0);
    if (area < best.area - 1e-6) {
      const sm = (s0 + s1) / 2;
      const tm = (t0 + t1) / 2;
      const long = s1 - s0 >= t1 - t0;
      best = {
        cx: sm * ux - tm * uz,
        cz: sm * uz + tm * ux,
        ang: long ? a : a + Math.PI / 2,
        length: Math.max(s1 - s0, t1 - t0),
        width: Math.min(s1 - s0, t1 - t0),
        area,
      };
    }
  }
  return best;
}

/** Plan ring (native x east, z south) extruded from y0 to y1. */
function prismFromRing(ring: number[][], y0: number, y1: number): T.BufferGeometry {
  const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)));
  const g = new T.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g.index ? g.toNonIndexed() : g;
}

/** Ring scaled toward its rectangle centre in the boat's own axes (keeps a cross or a pointed hull's shape, inset). */
function insetRing(ring: number[][], r: ReturnType<typeof minRect>, ds: number, dt: number): number[][] {
  const ux = Math.cos(r.ang);
  const uz = Math.sin(r.ang);
  const ks = Math.max(0.3, (r.length - 2 * ds) / r.length);
  const kt = Math.max(0.3, (r.width - 2 * dt) / r.width);
  return ring.map(([x, z]) => {
    const s = (x - r.cx) * ux + (z - r.cz) * uz;
    const t = -(x - r.cx) * uz + (z - r.cz) * ux;
    return [r.cx + ks * s * ux - kt * t * uz, r.cz + ks * s * uz + kt * t * ux];
  });
}

const HULL_H = 1.2;
// Cabin cladding varies boat to boat; alternate the three timber/paint tones the site is known for, by plan order.
const CLAD: Colour[] = ['ochre', 'copper', 'green', 'stone', 'ochre', 'brick'];
const HULLS: Colour[] = ['slate', 'slate', 'red', 'slate', 'blue', 'slate'];

function buildBoat(b: BuildingTools, boat: Boat, i: number): void {
  const ring = boat.ring as number[][];
  const r = minRect(ring);
  // Box local +Z must run along the boat: angle about Y that turns +Z onto the long axis (ux, uz).
  const yaw = Math.atan2(Math.cos(r.ang), Math.sin(r.ang));
  const at = (s: number, t: number): [number, number] => [
    r.cx + s * Math.cos(r.ang) - t * Math.sin(r.ang),
    r.cz + s * Math.sin(r.ang) + t * Math.cos(r.ang),
  ];
  const hull = HULLS[i % HULLS.length];
  b.add(prismFromRing(ring, 0, HULL_H - 0.12), hull);
  b.add(prismFromRing(insetRing(ring, r, 0.04, 0.04), HULL_H - 0.12, HULL_H), 'concrete'); // gunwale / deck edge
  // Timber step deck from the boardwalk up to the gunwale, at the end of the boat nearest the site centre.
  {
    const toward = r.cx * Math.cos(r.ang) + r.cz * Math.sin(r.ang) > 0 ? -1 : 1;
    const [sx, sz] = at(toward * (r.length / 2 + 0.7), 0);
    b.box(sx, 0, sz, 1.6, 0.45, 1.4, 'ochre', yaw);
    const [tx, tz] = at(toward * (r.length / 2 + 0.25), 0);
    b.box(tx, 0, tz, 1.2, 0.9, 0.5, 'ochre', yaw);
  }
  const top = Math.max(HULL_H + 2.0, boat.heightM);
  const cabinH = top - HULL_H;

  if (boat.kind === 'free') {
    // Cross or composite plan: the cabin follows the outline, inset; a window band on its long rectangle faces.
    b.add(prismFromRing(insetRing(ring, r, 0.6, 0.6), HULL_H, top), CLAD[i % CLAD.length]);
    b.add(prismFromRing(insetRing(ring, r, 0.45, 0.45), top, top + 0.12), 'slate');
    roof(b, boat, r, at, yaw, top, Math.min(r.length * 0.7, r.length - 2), Math.min(r.width * 0.5, r.width - 1.2), i);
    return;
  }
  if (boat.roof === 'hatch') {
    // Open barge: long low hatch coaming and cover, no cabin.
    const [x, z] = at(0, 0);
    b.box(x, HULL_H, z, r.width - 1.6, 0.7, r.length - 4.5, 'dark', yaw);
    b.box(x, HULL_H + 0.7, z, r.width - 1.4, 0.12, r.length - 4.2, 'slate', yaw);
    return;
  }
  const endInset = boat.kind === 'round' ? Math.min(2.2, r.length * 0.18) : 0.5;
  const cl = r.length - 2 * endInset;
  const cw = r.width - 0.8;
  const [x, z] = at(0, 0);
  if (boat.roof === 'glass') {
    // Greenhouse boat: glazed cabin on a low timber sill, white glazing bars.
    b.box(x, HULL_H, z, cw, 0.5, cl, CLAD[i % CLAD.length], yaw);
    b.box(x, HULL_H + 0.5, z, cw, cabinH - 0.5, cl, 'canopyGlass', yaw);
    for (let s = -cl / 2; s <= cl / 2 + 1e-6; s += cl / Math.max(1, Math.round(cl / 1.2))) {
      for (const side of [-1, 1]) {
        const [fx, fz] = at(s, side * (cw / 2 + 0.03));
        b.box(fx, HULL_H + 0.5, fz, 0.06, cabinH - 0.5, 0.06, 'frame', yaw);
      }
    }
    for (const side of [-1, 1]) {
      const [ex, ez] = at(0, side * (cw / 2));
      b.box(ex, top - 0.04, ez, 0.12, 0.1, cl + 0.1, 'frame', yaw);
    }
    return;
  }
  b.box(x, HULL_H, z, cw, cabinH, cl, CLAD[i % CLAD.length], yaw);
  // Window band along both long sides and one in each end.
  const winH = Math.min(1.1, cabinH - 0.9);
  const winY = HULL_H + Math.max(0.7, cabinH * 0.35);
  const n = Math.max(1, Math.floor((cl - 0.6) / 1.6));
  for (let k = 0; k < n; k++) {
    const s = -cl / 2 + 0.3 + (k + 0.5) * ((cl - 0.6) / n);
    for (const side of [-1, 1]) {
      const [wx, wz] = at(s, side * (cw / 2 + 0.02));
      b.box(wx, winY, wz, 0.06, winH, 0.9, 'glass', yaw);
      b.box(wx, winY - 0.06, wz, 0.08, 0.06, 1.0, 'frame', yaw);
    }
  }
  for (const end of [-1, 1]) {
    const [wx, wz] = at(end * (cl / 2 + 0.02), 0);
    b.box(wx, winY, wz, Math.min(1.2, cw - 0.8), winH, 0.06, 'glass', yaw);
  }
  if (boat.heightM > 6) {
    // Two-storey boat: an upper band of windows.
    for (let k = 0; k < n; k++) {
      const s = -cl / 2 + 0.3 + (k + 0.5) * ((cl - 0.6) / n);
      for (const side of [-1, 1]) {
        const [wx, wz] = at(s, side * (cw / 2 + 0.02));
        b.box(wx, winY + 2.6, wz, 0.06, winH, 0.9, 'glass', yaw);
      }
    }
  }
  roof(b, boat, r, at, yaw, top, cl, cw, i);
}

function roof(
  b: BuildingTools,
  boat: Boat,
  r: ReturnType<typeof minRect>,
  at: (s: number, t: number) => [number, number],
  yaw: number,
  top: number,
  cl: number,
  cw: number,
  i: number,
): void {
  const [x, z] = at(0, 0);
  if (boat.kind !== 'free') b.box(x, top, z, cw + 0.3, 0.12, cl + 0.3, boat.roof === 'green' ? 'green' : 'slate', yaw);
  if (boat.roof !== 'solar') return;
  // Solar panels in rows across the roof, tilted a few degrees: two rows on a wide boat, one on a narrow one.
  const rows = cw > 3.4 ? 2 : 1;
  const pw = Math.min(1.7, (cw - 0.4) / rows);
  const n = Math.max(1, Math.floor((cl - 0.6) / 1.05));
  for (let row = 0; row < rows; row++) {
    const t = rows === 1 ? 0 : (row - 0.5) * (pw + 0.12);
    for (let k = 0; k < n; k++) {
      const s = -((n - 1) * 1.05) / 2 + k * 1.05;
      const [px, pz] = at(s, t);
      const g = new T.BoxGeometry(pw, 0.05, 1.0);
      g.rotateX(0.0);
      g.rotateZ(((row === 0 ? 1 : -1) * 8 * Math.PI) / 180);
      g.translate(0, 0.025, 0);
      b.add(g, 'bronze', px, top + 0.14, pz, yaw);
    }
  }
  void r;
  void i;
}

export function buildDeCeuvel(_w: number, _d: number, b: BuildingTools): void {
  data.boats.forEach((boat, i) => buildBoat(b, boat, i));
}
