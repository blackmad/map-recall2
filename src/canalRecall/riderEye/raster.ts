/**
 * What a rider's camera sees of the ground, drawn in Node: a small depth-buffered rasteriser that keeps, per pixel, which
 * layer is seen, where, and whether another layer ties with it in the game's own depth buffer. Pure; no three.js, no DOM.
 * Metres in the game's local frame: x east, y north, z up.
 */
export type Vec3 = readonly [number, number, number];
export interface Camera { eye: Vec3; /** Degrees clockwise from north. */ bearingDeg: number; /** Degrees below the horizon. */ downDeg: number; vfovDeg: number; width: number; height: number; near: number; far: number }
/** One mesh to draw. `code` is what `Seen.code` reads where it wins. `kept`: the shader's own discard (the water cut), by x and y. */
export interface Drawable { code: number; positions: ArrayLike<number>; indices: ArrayLike<number>; /** Polygon offset factor k: the game draws a layer with factor -k and units -2k. */ offset: number; doubleSided: boolean; kept?: (x: number, y: number) => boolean }

/** The game's depth buffer: 24 bits. */
export const DEPTH_STEP = 2 ** -24;
/** Two layers this many depth steps apart or closer change places as the camera moves. */
export const TIE_STEPS = 2;
export const NOTHING = 0;

export interface Seen {
  width: number; height: number;
  /** Code of the surface seen; NOTHING where the sky shows. */
  code: Uint16Array;
  /** 1 over the distance along the view axis; 0 where nothing is drawn. */
  inv: Float64Array;
  /** The seen triangle: the upward part of its normal, and how far it climbs from its lowest corner to its highest, metres. */
  up: Float32Array; rise: Float32Array;
  /** Code of another layer that ties with the seen one in depth; NOTHING where none does. */
  tie: Uint16Array;
}

export interface View extends Camera { forward: Vec3; right: Vec3; upward: Vec3; tan: number }
export function viewOf(c: Camera): View {
  const b = c.bearingDeg * Math.PI / 180, d = c.downDeg * Math.PI / 180, sb = Math.sin(b), cb = Math.cos(b), sd = Math.sin(d), cd = Math.cos(d);
  return { ...c, forward: [sb * cd, cb * cd, -sd], right: [cb, -sb, 0], upward: [sb * sd, cb * sd, cd], tan: Math.tan(c.vfovDeg * Math.PI / 360) };
}
/** The direction through the middle of a pixel, with a length of 1 along the view axis. */
export function rayAt(v: View, i: number, j: number): [number, number, number] {
  const a = ((i + 0.5) / v.width * 2 - 1) * v.tan * v.width / v.height, u = (1 - (j + 0.5) / v.height * 2) * v.tan;
  return [v.forward[0] + v.right[0] * a + v.upward[0] * u, v.forward[1] + v.right[1] * a + v.upward[1] * u, v.forward[2] + v.right[2] * a + v.upward[2] * u];
}
/** The point seen at a pixel, or null where nothing is drawn. */
export function pointAt(v: View, s: Seen, k: number): [number, number, number] | null {
  if (!s.inv[k]) return null;
  const r = rayAt(v, k % s.width, Math.floor(k / s.width)), d = 1 / s.inv[k];
  return [v.eye[0] + r[0] * d, v.eye[1] + r[1] * d, v.eye[2] + r[2] * d];
}

export function draw(v: View, meshes: readonly Drawable[], reachM = 260): Seen {
  const { width: W, height: H, near } = v, n = W * H, far = v.far, F = far / (far - near), fx = H / 2 / v.tan;
  const depth = new Float64Array(n).fill(1), code = new Uint16Array(n), inv = new Float64Array(n), up = new Float32Array(n), rise = new Float32Array(n), tie = new Uint16Array(n);
  // The slope of depth per pixel is taken at the size of the game's own picture, not of this smaller one.
  const slopeScale = H / 900;
  const poly = new Float64Array(12);
  const each = (m: Drawable, put: (k: number, z: number, w: number, nz: number, rise: number) => void): void => {
    const P = m.positions, I = m.indices, [ex, ey, ez] = v.eye, [f, r, u] = [v.forward, v.right, v.upward];
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const ax = P[a] - ex, ay = P[a + 1] - ey, bx = P[b] - ex, by = P[b + 1] - ey, cx = P[c] - ex, cy = P[c + 1] - ey;
      if ((ax > reachM && bx > reachM && cx > reachM) || (ax < -reachM && bx < -reachM && cx < -reachM) || (ay > reachM && by > reachM && cy > reachM) || (ay < -reachM && by < -reachM && cy < -reachM)) continue;
      const az = P[a + 2] - ez, bz = P[b + 2] - ez, cz = P[c + 2] - ez;
      const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), L = Math.hypot(nx, ny, nz);
      if (L < 1e-12) continue;
      const facing = nx * ax + ny * ay + nz * az;
      if (facing >= 0 && !m.doubleSided) continue;
      const climb = Math.max(az, bz, cz) - Math.min(az, bz, cz);
      // Into view space, then clipped at the near plane.
      const d0 = f[0] * ax + f[1] * ay + f[2] * az, d1 = f[0] * bx + f[1] * by + f[2] * bz, d2 = f[0] * cx + f[1] * cy + f[2] * cz;
      if (d0 < near && d1 < near && d2 < near) continue;
      const x = [r[0] * ax + r[1] * ay, r[0] * bx + r[1] * by, r[0] * cx + r[1] * cy], y = [u[0] * ax + u[1] * ay + u[2] * az, u[0] * bx + u[1] * by + u[2] * bz, u[0] * cx + u[1] * cy + u[2] * cz], d = [d0, d1, d2];
      let count = 0;
      for (let q = 0; q < 3; q++) {
        const p = (q + 2) % 3, inQ = d[q] >= near, inP = d[p] >= near;
        if (inQ !== inP) { const s = (near - d[p]) / (d[q] - d[p]); poly[count * 3] = x[p] + (x[q] - x[p]) * s; poly[count * 3 + 1] = y[p] + (y[q] - y[p]) * s; poly[count * 3 + 2] = near; count++; }
        if (inQ) { poly[count * 3] = x[q]; poly[count * 3 + 1] = y[q]; poly[count * 3 + 2] = d[q]; count++; }
      }
      // The triangle's plane gives 1/distance as a linear function of the pixel: exact, whatever the clip did.
      const pn = [nx * r[0] + ny * r[1] + nz * r[2], nx * u[0] + ny * u[1] + nz * u[2], nx * f[0] + ny * f[1] + nz * f[2]];
      if (Math.abs(facing) < 1e-12) continue;
      const wx = pn[0] / facing / fx, wy = -pn[1] / facing / fx, w0 = (pn[2] + pn[0] * (0.5 - W / 2) / fx - pn[1] * (0.5 - H / 2) / fx) / facing;
      const push = m.offset ? -(m.offset * Math.max(Math.abs(wx), Math.abs(wy)) * F * near * slopeScale + 2 * m.offset * DEPTH_STEP) : 0;
      for (let q = 1; q + 1 < count; q++) {
        const sx = (o: number) => W / 2 + poly[o * 3] / poly[o * 3 + 2] * fx - 0.5, sy = (o: number) => H / 2 - poly[o * 3 + 1] / poly[o * 3 + 2] * fx - 0.5;
        const X0 = sx(0), Y0 = sy(0), X1 = sx(q), Y1 = sy(q), X2 = sx(q + 1), Y2 = sy(q + 1), det = (Y1 - Y2) * (X0 - X2) + (X2 - X1) * (Y0 - Y2);
        if (Math.abs(det) < 1e-12) continue;
        const j0 = Math.max(0, Math.ceil(Math.min(Y0, Y1, Y2))), j1 = Math.min(H - 1, Math.floor(Math.max(Y0, Y1, Y2)));
        for (let j = j0; j <= j1; j++) {
          // The span of the row inside the triangle, from its three edges.
          let lo = 0, hi = W - 1;
          const cut = (g: number, h: number): void => { if (g > 0) lo = Math.max(lo, -h / g); else if (g < 0) hi = Math.min(hi, -h / g); else if (h < -1e-9) hi = -1; };
          const ga = (Y1 - Y2) / det, ha = (-(Y1 - Y2) * X2 + (X2 - X1) * (j - Y2)) / det, gb = (Y2 - Y0) / det, hb = (-(Y2 - Y0) * X2 + (X0 - X2) * (j - Y2)) / det;
          cut(ga, ha); cut(gb, hb); cut(-ga - gb, 1 - ha - hb);
          for (let i = Math.ceil(lo - 1e-9), i1 = Math.floor(hi + 1e-9); i <= i1; i++) {
            const w = w0 + wx * i + wy * j;
            if (!(w > 0)) continue;
            put(j * W + i, F * (1 - near * w) + push, w, nz / L, climb);
          }
        }
      }
    }
  };
  const kept = (m: Drawable, k: number, w: number): boolean => { if (!m.kept) return true; const q = rayAt(v, k % W, Math.floor(k / W)); return m.kept(v.eye[0] + q[0] / w, v.eye[1] + q[1] / w); };
  for (const m of meshes) each(m, (k, z, w, nz, climb) => { if (z < depth[k] && kept(m, k, w)) { depth[k] = z; code[k] = m.code; inv[k] = w; up[k] = nz; rise[k] = climb; } });
  for (const m of meshes) each(m, (k, z, w) => { if (m.code !== code[k] && z - depth[k] <= TIE_STEPS * DEPTH_STEP && kept(m, k, w)) tie[k] = m.code; });
  return { width: W, height: H, code, inv, up, rise, tie };
}
