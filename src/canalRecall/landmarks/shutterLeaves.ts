/**
 * Hinged shutter leaves at an opening: one leaf or a pair, each hinged on a jamb and swung open by an angle, so a
 * warehouse's loading doors read as doors with their leaves standing open beside them.
 *
 * Why (2026-12-11, monument lane mon-herengracht-155-165): Herengracht 157 (rijksmonument 1561, "pakhuis met klokgevel
 * (XVIIIb) en houten pui") has one column of loading doors over five floors, each with two pale shutter leaves folded back
 * flat against the brick either side of it (panoramas TMX7316010203-002865_pano_0024_000068, December 2022, and
 * TMX7316010203-002968_pano_0000_000676, February 2023); the hatches in the necks of 161 and 163 have their pairs too. The
 * kit could only paint a pale band beside the opening, which reads as a pier, not as two leaves. Pure layout, no three.js;
 * nothing changes for a model that does not call it.
 *
 * Coordinates: t along the wall (the opening centred at `t`, increasing to the viewer's right), y up, o out of the wall
 * face (0 = the face). A leaf is a box `width` x (y1 - y0) x `thick`; `rotY` turns it about the vertical hinge line in the
 * wall frame whose local x is t and local z is o (three.js rotateY), `x`/`z` are the box's extent before the turn, with the
 * hinge on x = 0, z = 0.
 */
export interface ShutterOptions {
  /** 2 (default): a pair, one leaf on each jamb; 1: a single leaf hinged on `side`. */
  leaves?: 1 | 2;
  /** The jamb a single leaf hangs on: -1 left (default), 1 right. */
  side?: -1 | 1;
  /** Leaf width (m); default the opening's width over the number of leaves (a pair closes the opening). */
  width?: number;
  /** Opening angle (deg): 0 closed over the opening, 90 square off the wall, 180 (default) folded flat against the wall. */
  open?: number;
  /** The leaves' height span (m); default the opening's. */
  y?: [number, number];
  /** Leaf thickness (m), default 0.06: a leaf lying on the wall stands that far proud (trim stands 5 cm or more off a wall). */
  thick?: number;
  /** Horizontal rails across each leaf's face (default 0), 5 cm proud of it; drawn only on a closed or flat-open leaf. */
  rails?: number;
  /**
   * Radius (m) of a rounded top corner on each leaf's free edge (lane mon-geldersekade-20261212, Kromme Waal 34): the
   * warehouse's leaves at its round-headed loading doors are cut round at the top on the side away from the hinge, so,
   * folded open, each leaf's top falls in a quarter round towards its outer edge. Capped at the leaf's width and height.
   * Absent or 0: square leaves (no `outline`), exactly as before.
   */
  roundTop?: number;
}

export interface ShutterLeaf {
  side: -1 | 1;
  /** hinge position along the wall (t) */
  hinge: number;
  /** the box before the turn: x from x[0] to x[1], z from z[0] to z[1] (hinge at the origin) */
  x: [number, number];
  z: [number, number];
  y0: number;
  y1: number;
  /** three.js rotateY angle (radians) in the wall frame */
  rotY: number;
  /** the leaf's footprint after the turn: four (t, o) corners */
  corners: [number, number][];
  /** rails on the leaf's face (flat-open or closed leaves only): centre t, width, bottom y, height, back o and depth */
  rails: {t: number; w: number; y: number; h: number; o: number; d: number}[];
  /** with `roundTop`: the leaf's face outline counter-clockwise in its box coordinates (x as `x`, y absolute), the top
   * corner on the free edge rounded; the leaf is this outline extruded over `z`. Absent: the box. */
  outline?: [number, number][];
}

/** The leaves of the shutters at an opening `w` wide centred at `t`, spanning `y`. */
export function shutterLeaves(t: number, w: number, y: [number, number], o: ShutterOptions = {}): ShutterLeaf[] {
  const n = o.leaves ?? 2, open = o.open ?? 180, th = o.thick ?? 0.06, [y0, y1] = o.y ?? y;
  if (!(w > 0) || !(y1 > y0)) throw Error('shutterLeaves: the opening needs a positive width and height');
  if (n !== 1 && n !== 2) throw Error('shutterLeaves: one leaf or a pair');
  if (!(open >= 0 && open <= 180)) throw Error('shutterLeaves: the angle runs from 0 (closed) to 180 (flat open)');
  if (!(th > 0)) throw Error('shutterLeaves: positive thickness');
  const lw = o.width ?? w / n;
  if (!(lw > 0)) throw Error('shutterLeaves: positive leaf width');
  const sides: (-1 | 1)[] = n === 2 ? [-1, 1] : [o.side ?? -1];
  const th0 = (open * Math.PI) / 180, back = open > 90;
  return sides.map(side => {
    const hinge = t + side * w / 2;
    // left leaf: built along +x and turned by -angle (closed it reaches into the opening); right leaf: along -x, turned by +angle.
    // Past square the leaf's thickness is built on the other face, so a flat-open leaf lies on the wall, not inside it.
    const x: [number, number] = side < 0 ? [0, lw] : [-lw, 0];
    const z: [number, number] = back ? [-th, 0] : [0, th];
    const rotY = side < 0 ? -th0 : th0;
    const turn = (px: number, pz: number): [number, number] =>
      [r6(hinge + px * Math.cos(rotY) + pz * Math.sin(rotY)), r6(-px * Math.sin(rotY) + pz * Math.cos(rotY))];
    const corners = [turn(x[0], z[0]), turn(x[1], z[0]), turn(x[1], z[1]), turn(x[0], z[1])];
    const flat = open === 0 || open === 180, rails: ShutterLeaf['rails'] = [];
    if (flat && (o.rails ?? 0) > 0) {
      const ts = corners.map(c => c[0]), oMax = Math.max(...corners.map(c => c[1]));
      const k = o.rails!, h = Math.min(0.08, (y1 - y0) / (3 * k + 1));
      for (let i = 1; i <= k; i++) rails.push({t: r6((Math.min(...ts) + Math.max(...ts)) / 2), w: r6(lw - 0.04), y: r6(y0 + (y1 - y0) * i / (k + 1) - h / 2), h: r6(h), o: oMax, d: 0.05});
    }
    const rr = Math.min(o.roundTop ?? 0, lw, y1 - y0);
    if (rr > 0) {
      // the free edge: x = lw for a left leaf, x = -lw for a right one; the quarter round sits inside that top corner
      const arc: [number, number][] = [];
      for (let i = 0; i <= ROUND_STEPS; i++) {
        const a = (Math.PI / 2) * i / ROUND_STEPS;
        arc.push(side < 0 ? [r6(lw - rr + rr * Math.cos(a)), r6(y1 - rr + rr * Math.sin(a))] : [r6(-lw + rr - rr * Math.sin(a)), r6(y1 - rr + rr * Math.cos(a))]);
      }
      const outline: [number, number][] = side < 0
        ? [[0, y0], [lw, y0], ...arc, [0, y1]]
        : [[-lw, y0], [0, y0], [0, y1], ...arc];
      // a right leaf's arc runs from the top (x = -lw + rr) down to the free edge; drop a repeated point where rr = lw
      return {side, hinge: r6(hinge), x, z, y0, y1, rotY, corners, rails, outline: outline.filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1])};
    }
    return {side, hinge: r6(hinge), x, z, y0, y1, rotY, corners, rails};
  });
}

const ROUND_STEPS = 6;
const r6 = (v: number) => Math.round(v * 1e6) / 1e6 + 0;
