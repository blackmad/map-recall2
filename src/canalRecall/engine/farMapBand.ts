/**
 * How high on the screen the far map (overviewLayer.ts) still shows. The own ground covers a disc round the rider and the
 * far map is discarded in it, so from a low eye all of it that is left is a strip under the horizon: from a bike with
 * 1,200 m covered, under 2 px. Its streets and rails were still 35 of a phone's 258 draws and a tenth of its triangles.
 */
/** Streets and rails of the far map are not drawn in a strip lower than this, CSS px. */
export const FAR_LINES_MIN_BAND_PX = 3;

/** The eye's height over world z = 0 and the focal length in half screen heights, from a column-major clip-from-world matrix in metres. */
export function eyeOf(m: ArrayLike<number>): { heightM: number; focal: number } | null {
  // clip x, y and w are all 0 at the eye: three planes through one point.
  const X = [m[0], m[4], m[8], m[12]], Y = [m[1], m[5], m[9], m[13]], W = [m[3], m[7], m[11], m[15]];
  const minor = (a: number, b: number) => X[a] * (Y[b] * W[3] - Y[3] * W[b]) - X[b] * (Y[a] * W[3] - Y[3] * W[a]) + X[3] * (Y[a] * W[b] - Y[b] * W[a]);
  const det = X[0] * (Y[1] * W[2] - Y[2] * W[1]) - X[1] * (Y[0] * W[2] - Y[2] * W[0]) + X[2] * (Y[0] * W[1] - Y[1] * W[0]);
  const w = Math.hypot(W[0], W[1], W[2]);
  if (!det || !w) return null;
  return { heightM: -minor(0, 1) / det, focal: Math.hypot(Y[0], Y[1], Y[2]) / w };
}

/** Height on screen, CSS px, between the horizon and level ground `awayM` from an eye `heightM` over it. */
export const bandPx = (eye: { heightM: number; focal: number }, awayM: number, viewportPx: number): number =>
  awayM > 0 ? Math.abs(eye.heightM) / awayM * eye.focal * viewportPx / 2 : Infinity;
