/**
 * A standing stork (ooievaar) as a few distinct bodies: an upright oval body, a long S-less neck, a small head, a long
 * tapering beak, two thin legs and folded wings with dark flight feathers. Pure parts in the bird's own frame, no
 * three.js:
 *   x  across the bird (its right is -x), y up from the feet, z the way the beak points.
 * Every size scales with `height` (feet to crown).
 *
 * Why (2026-11-29, landmarks r22-c, Onder de Ooievaar, Prinsengracht 808 / Utrechtsestraat 119, Gebr. van Gendt 1906-07):
 * the building is named for the stork that stands on its Prinsengracht chimney (Gemeente Amsterdam panorama
 * b_20250120 / x01-345 2025 crop: a white bird ~0.8 m tall on the chimney cap, beak to the canal). animal-kit.ts has a
 * squirrel, a rabbit and a dove, sized for a bridge relief; a stork is a long-legged, long-necked silhouette that a dove
 * scaled up does not read as. Nothing changes for models that do not call it.
 */
export type V3 = [number, number, number];

export interface StorkPart {
  kind: 'ellipsoid' | 'rod';
  /** Which paint: the white plumage, the black flight feathers, or the red beak and legs. */
  tone: 'white' | 'black' | 'red';
  /** ellipsoid: centre and radii; rod: from, to and radii at each end. */
  centre?: V3;
  radii?: V3;
  /** Rotation about x (radians, + tips the +z end up), ellipsoids only. */
  tiltX?: number;
  from?: V3;
  to?: V3;
  r0?: number;
  r1?: number;
}

export interface StorkFigure {
  parts: StorkPart[];
  /** Overall bounds in the bird frame: [min, max] per axis. */
  bounds: [V3, V3];
}

export function storkFigure(height: number): StorkFigure {
  if (!(height > 0.1 && height < 5)) throw new Error('storkFigure: height must be between 0.1 and 5 m');
  const k = height / 1.0; // authored for a 1 m bird
  const s = (v: V3): V3 => [v[0] * k, v[1] * k, v[2] * k];
  const parts: StorkPart[] = [
    {kind: 'ellipsoid', tone: 'white', centre: s([0, 0.52, -0.02]), radii: s([0.1, 0.13, 0.2]), tiltX: 0.35},          // body
    {kind: 'ellipsoid', tone: 'black', centre: s([0.08, 0.5, -0.09]), radii: s([0.035, 0.1, 0.19]), tiltX: 0.3},         // right wing
    {kind: 'ellipsoid', tone: 'black', centre: s([-0.08, 0.5, -0.09]), radii: s([0.035, 0.1, 0.19]), tiltX: 0.3},        // left wing
    {kind: 'rod', tone: 'white', from: s([0, 0.6, 0.12]), to: s([0, 0.86, 0.17]), r0: 0.045 * k, r1: 0.03 * k},          // neck
    {kind: 'ellipsoid', tone: 'white', centre: s([0, 0.9, 0.19]), radii: s([0.042, 0.045, 0.06])},                       // head
    {kind: 'rod', tone: 'red', from: s([0, 0.89, 0.24]), to: s([0, 0.82, 0.46]), r0: 0.018 * k, r1: 0.004 * k},          // beak
    {kind: 'rod', tone: 'red', from: s([0.04, 0.42, 0]), to: s([0.04, 0, 0.02]), r0: 0.012 * k, r1: 0.01 * k},             // right leg
    {kind: 'rod', tone: 'red', from: s([-0.04, 0.42, 0]), to: s([-0.04, 0, -0.02]), r0: 0.012 * k, r1: 0.01 * k},          // left leg
  ];
  const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
  const grow = (p: V3, r: V3) => { for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - r[i]); hi[i] = Math.max(hi[i], p[i] + r[i]); } };
  for (const p of parts) {
    if (p.kind === 'ellipsoid') { const m = Math.max(...p.radii!); grow(p.centre!, [p.radii![0], m, m]); }
    else { grow(p.from!, [p.r0!, p.r0!, p.r0!]); grow(p.to!, [p.r1!, p.r1!, p.r1!]); }
  }
  return {parts, bounds: [lo, hi]};
}
