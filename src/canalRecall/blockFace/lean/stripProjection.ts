/**
 * Lean faces Round E 1: the strip's projection. The rectified strip (scripts/block-face/intake.ts `stripFace`) is not an
 * orthographic elevation of everything over the front: each panorama pixel is projected onto the frontage plane from the
 * camera, about 10 m out and 2.44 m up. A point ON the plane lands where it is; a point set back from it (a roof slope,
 * a mansard, a dormer on the roof) lands where its sight line crosses the plane, lower than its plumb height:
 *
 *   y = c + (h - c) * D / (D + d)        (c camera height, D standoff to the plane, h height, d set-back behind the plane)
 *
 * A 2.5 m mansard at 70 degrees over a 14.2 m cornice, seen from 10.8 m, reads 1.4 m on the strip (mieris-24-30). The
 * model-ortho render the settles read against it is plumb, so a settle that matches the two lowers real roofs; these
 * helpers turn one into the other. Pure maths, no I/O.
 */

/** The camera of a strip span: standoff from the span's frontage plane and height over the strip foot (m). */
export interface StripCamera { standoffM: number; heightM: number }

export const STRIP_PROJECTION = {
  /** Camera height over the strip ground when the panorama's published height is implausible (da-costa-block lensFor). */
  cameraHeightM: 2.44,
  /** The kit's attic face pitch (degrees; intent.ts `continuity.roof.pitchDeg` default). */
  atticPitchDeg: 70,
  /** The attic face's foot behind the frontage when the front carries dormers (houseRoof.ts DORMER_FACE_SETBACK_M). */
  dormerSetbackM: 0.4,
} as const;

/** A set-back point (height `heightM` over the strip foot, `depthM` behind the frontage plane) as the strip shows it. */
export function projectedHeight(cam: StripCamera, heightM: number, depthM: number): number {
  const d = Math.max(0, depthM);
  return cam.heightM + (heightM - cam.heightM) * cam.standoffM / (cam.standoffM + d);
}

/**
 * The top of a roof face rising `riseM` from the eaves (`eavesM` over the foot, on the frontage plane) at `pitchDeg`,
 * as a rise over the eaves on the strip. Monotone in `riseM`. A face flatter than the sight line to the eaves
 * (pitch under atan((eaves - c) / D), about 47 degrees over a 14 m cornice from 10.8 m) stays behind the cornice at
 * any rise: 0.
 */
export function projectedRise(cam: StripCamera, eavesM: number, riseM: number, pitchDeg: number = STRIP_PROJECTION.atticPitchDeg, setbackM = 0): number {
  if (riseM <= 0) return riseM;
  const k = 1 / Math.tan(pitchDeg * Math.PI / 180);
  return Math.max(0, projectedHeight(cam, eavesM + riseM, setbackM + riseM * k) - eavesM);
}

/**
 * The plumb rise of a roof face at `pitchDeg` whose top reads `projectedM` over the eaves on the strip (inverse of
 * `projectedRise`, the face's foot `setbackM` behind the frontage):
 * r = ((E + p - c)(D + s) - (E - c) D) / (D - (E + p - c) cot pitch). Infinity when no face at that pitch reaches that
 * high on the strip (its sight line runs over the face's horizon).
 */
export function plumbRise(cam: StripCamera, eavesM: number, projectedM: number, pitchDeg: number = STRIP_PROJECTION.atticPitchDeg, setbackM = 0): number {
  if (projectedM <= 0) return projectedM;
  const k = 1 / Math.tan(pitchDeg * Math.PI / 180), P = eavesM + projectedM - cam.heightM, D = cam.standoffM, den = D - P * k;
  return den > 0 ? Math.max(0, (P * (D + setbackM) - (eavesM - cam.heightM) * D) / den) : Infinity;
}

/** The standoff of a strip span: the median over its fused panoramas of distance x cos(obliquity) (strip.json spans). */
export function spanStandoff(panoramas: readonly {distanceM: number; obliquityDeg: number}[]): number | null {
  const v = panoramas.map(p => p.distanceM * Math.cos(p.obliquityDeg * Math.PI / 180)).filter(Number.isFinite).sort((a, b) => a - b);
  return v.length ? v[v.length >> 1] : null;
}

/** A strip span's camera (strip.json `cameraHeightM` when the strip was cut with one, else the default mast). */
export function spanCamera(span: {panoramas: readonly {distanceM: number; obliquityDeg: number}[]}, cameraHeightM?: number): StripCamera | null {
  const standoffM = spanStandoff(span.panoramas);
  return standoffM === null ? null : {standoffM, heightM: cameraHeightM ?? STRIP_PROJECTION.cameraHeightM};
}

/**
 * The highest point of a set of roof points (each `{alongM, depthM, heightM}`, depth behind the frontage plane) as the
 * strip shows it, per column of `stepM` from `x0` to `x1` along the front: the silhouette's top in strip metres. The
 * horizontal shift of a set-back point (its x moves toward the camera's foot by the same D / (D + d)) is applied with
 * the camera at `cameraAlongM`.
 */
export function projectedSilhouette(cam: StripCamera & {cameraAlongM: number}, points: readonly {alongM: number; depthM: number; heightM: number}[], x0: number, x1: number, stepM = 0.1): (number | null)[] {
  const n = Math.max(1, Math.round((x1 - x0) / stepM)), tops: (number | null)[] = Array(n).fill(null);
  for (const p of points) {
    const k = cam.standoffM / (cam.standoffM + Math.max(0, p.depthM));
    const x = cam.cameraAlongM + (p.alongM - cam.cameraAlongM) * k, y = cam.heightM + (p.heightM - cam.heightM) * k;
    const i = Math.floor((x - x0) / stepM);
    if (i < 0 || i >= n) continue;
    if (tops[i] === null || y > tops[i]!) tops[i] = y;
  }
  return tops;
}

/**
 * The review camera that sees a model as a strip span sees the street (scripts/block-face/lean/pano-view.ts): the
 * panorama's pose (`eye`, chunk frame: x along the face, y up over the strip foot, z outward) looking square at the
 * span's frontage plane (a -> b, a on the left seen from the street, outward normal right x up), so the image plane is
 * parallel to the facade. A symmetric frustum wide enough for the span, then `crop` to the span's strip frame: an
 * off-axis frustum, cut. At `ppm` on the plane a point ON it lands on its strip pixel; a set-back point where its sight
 * line crosses it (`projectedHeight`), as the rectification put it.
 */
export interface PanoView { eye: [number, number, number]; target: [number, number, number]; fov: number; width: number; height: number; standoffM: number; alongM: number; crop: {left: number; top: number; width: number; height: number} }

export function panoView(o: {eye: readonly [number, number, number]; a: readonly [number, number]; b: readonly [number, number]; topM: number; ppm: number}): PanoView | null {
  const dx = o.b[0] - o.a[0], dz = o.b[1] - o.a[1], L = Math.hypot(dx, dz);
  if (!(L > 0)) return null;
  const ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
  const ex = o.eye[0] - o.a[0], ez = o.eye[2] - o.a[1];
  const D = ex * nx + ez * nz, s = ex * ux + ez * uz, cy = o.eye[1];
  if (!(D > 0.5)) return null;
  const halfW = Math.ceil(Math.max(Math.abs(s), Math.abs(L - s)) * o.ppm) + 2, halfH = Math.ceil(Math.max(o.topM - cy, cy) * o.ppm) + 2;
  const fov = 2 * Math.atan(halfH / (o.ppm * D)) * 180 / Math.PI;
  return {
    eye: [o.eye[0], o.eye[1], o.eye[2]], target: [o.eye[0] - nx, o.eye[1], o.eye[2] - nz], fov, width: 2 * halfW, height: 2 * halfH, standoffM: D, alongM: s,
    crop: {left: Math.round(halfW - s * o.ppm), top: Math.round(halfH - (o.topM - cy) * o.ppm), width: Math.round(L * o.ppm), height: Math.round(o.topM * o.ppm)},
  };
}
