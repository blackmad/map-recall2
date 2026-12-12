/**
 * Hoist beam (hijsbalk) at the top of a canal house: a timber beam standing square out of the gable under its crown, the
 * hook hanging from its end, and, on most houses, a small pitched hood (hijsbalkkap) of two boards over it.
 *
 * Why (2026-12-12, monument lane mon-herengracht-pass2): Bergstraat 5 (rijksmonument 396, "halsgevel ... met oeil-de-boeuf
 * om de hijsbalk") has its beam framed by the round window, and the Singel and Herengracht fronts of ensemble 25 carry
 * beams in their necks and attics. The hand-block kit could only paint a dark slab flush on the wall, which reads as a
 * shadow, not as a beam reaching over the street. Pure layout, no three.js; nothing changes for a model that does not call it.
 *
 * Coordinates: t along the wall (the beam centred at `t`, increasing to the viewer's right), y up, o out of the wall face
 * (0 = the face). Every part is a box: centre t, width (along t), bottom y, height, back o, depth (along o), and `tilt`, a
 * turn (radians) about the box's own axis along o (three.js rotateZ, positive lifts the box's +t end) through the box's
 * centre.
 */
export interface HoistBeamOptions {
  /** How far the beam stands out of the wall (m), default 0.9. */
  reach?: number;
  /** The beam's section: width and height (m), default 0.16 x 0.2. */
  section?: [number, number];
  /** How far the beam runs back into the wall (m), default 0.1: it stays attached to a wall drawn a little proud. */
  sink?: number;
  /** A pitched hood over the beam: its pitch (deg, default 35), how far it overhangs the beam's end (default 0.08) and its
   * eaves width either side of the beam's axis (default 0.24). Absent: no hood. */
  hood?: {pitch?: number; overhang?: number; half?: number};
  /** A hook hanging from the beam's end, `drop` m long (default 0.3). Absent: no hook. */
  hook?: {drop?: number};
}

export interface HoistBox {
  part: 'beam' | 'hood' | 'hook';
  t: number;
  w: number;
  y: number;
  h: number;
  o: number;
  d: number;
  tilt: number;
}

const r6 = (v: number) => Math.round(v * 1e6) / 1e6 + 0;

/** The boxes of a hoist beam whose underside is at `y`, centred at `t`. */
export function hoistBeamParts(t: number, y: number, o: HoistBeamOptions = {}): HoistBox[] {
  const reach = o.reach ?? 0.9, [bw, bh] = o.section ?? [0.16, 0.2], sink = o.sink ?? 0.1;
  if (!(reach > 0)) throw Error('hoistBeamParts: the beam needs a positive reach');
  if (!(bw > 0 && bh > 0)) throw Error('hoistBeamParts: positive section');
  if (!(sink >= 0)) throw Error('hoistBeamParts: the sink cannot be negative');
  const out: HoistBox[] = [{part: 'beam', t: r6(t), w: bw, y: r6(y), h: bh, o: r6(-sink), d: r6(reach + sink), tilt: 0}];
  if (o.hood) {
    const pitch = ((o.hood.pitch ?? 35) * Math.PI) / 180, over = o.hood.overhang ?? 0.08, half = o.hood.half ?? 0.24, th = 0.03;
    if (!(pitch > 0 && pitch < Math.PI / 2)) throw Error('hoistBeamParts: the hood pitch runs between 0 and 90 degrees');
    if (!(half > bw / 2)) throw Error('hoistBeamParts: the hood must be wider than the beam');
    // each board runs from the ridge (over the beam's axis, just clear of its top) down to its eaves at `half` off the axis
    const run = half / Math.cos(pitch), rise = half * Math.tan(pitch), ridge = y + bh + 0.02 + rise;
    for (const side of [-1, 1] as const) {
      // the board's centre, half way down its slope; its own width lies along the slope
      const ct = t + (side * half) / 2, cy = ridge - rise / 2 - th / 2;
      out.push({part: 'hood', t: r6(ct), w: r6(run), y: r6(cy - th / 2), h: th, o: r6(-sink), d: r6(reach + sink + over), tilt: r6(-side * pitch)});
    }
  }
  if (o.hook) {
    const drop = o.hook.drop ?? 0.3;
    if (!(drop > 0)) throw Error('hoistBeamParts: positive hook drop');
    out.push({part: 'hook', t: r6(t), w: 0.03, y: r6(y - drop), h: r6(drop), o: r6(reach - 0.12), d: 0.03, tilt: 0});
  }
  return out;
}
