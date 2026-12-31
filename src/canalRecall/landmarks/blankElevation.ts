/**
 * Blank wall patches of a model, measured the way a rider sees them: on straight-on elevations, not per wall plane.
 *
 * `glbQuality.findBlankWalls` asks of each flat wall "does it carry any opening?". It misses two shapes riders notice
 * (Nieuwe Kerk, Dam front, 2026-12-22): a front cut into short planes by buttresses, where every plane is too small to
 * report, and a big wall with a few windows in one corner. Here the model is drawn from each direction its walls face,
 * nearest surface wins, and the largest rectangles of plain wall are taken from the picture.
 *
 * A cell is wall when its nearest surface is upright, faces the viewer and carries a wall material (brick, stucco, stone,
 * slate, cladding). Glass, frames, doors, signs, awnings and shop rooms end a rectangle, and so does a step in depth of
 * more than STEP_M (two buildings behind each other are two walls) or a change to a painted panel (a painted door).
 */
export type SurfaceClass = 'wall' | 'panel' | 'opening';

const OPENING_SLOTS = new Set(['glass', 'frame', 'door', 'accent']);
const OPENING_SURFACES = new Set(['shopRoom', 'void', 'sign', 'awning', 'shop', 'door', 'glass']);

/** What a material counts as on an elevation. `paint` is cladding or a painted door: plain only next to itself. */
export function surfaceClass(m: {name: string; slot?: string; tint?: string; retailBay?: boolean; windowGrid?: boolean; textured?: boolean}): SurfaceClass {
  // A shop bay the game fills with a live room, a wall the shader paints windows on, and a wall with a picture of its windows.
  if (m.retailBay || m.windowGrid || m.textured) return 'opening';
  if (/^(sign-label|decal|leafpaint|lod-)/.test(m.name) || /glass|door|window|sign_logos/i.test(m.name)) return 'opening';
  if (m.slot && OPENING_SLOTS.has(m.slot)) return 'opening';
  if (m.tint && OPENING_SURFACES.has(m.tint)) return 'opening';
  return m.slot === 'paint' ? 'panel' : 'wall';
}

export interface BlankPatch {
  /** Compass bearing the patch faces (deg clockwise from north), in the frame of the positions passed in. */
  bearingDeg: number;
  widthM: number; heightM: number; areaM2: number;
  /** Height of its lower edge over the model origin. */
  bottomM: number;
  /** Middle of the patch on the wall: east, up, south. */
  centre: [number, number, number];
}

export const PATCH = {cellM: 0.25, maxCells: 1_200_000, minSideM: 4.5, minAreaM2: 40, stepM: 1.5, perBearing: 6, minBearingAreaM2: 40, bearingBinDeg: 10} as const;

export interface ElevationSoup {positions: ArrayLike<number>; indices: ArrayLike<number>; triClass: ArrayLike<number>}
export const CLASS_CODE: Record<SurfaceClass, number> = {wall: 1, panel: 2, opening: 3};

const bearingDelta = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** The directions walls face, by area: local peaks of a histogram of upright triangles, both ways round (winding is not trusted). */
export function wallBearings(s: ElevationSoup): number[] {
  const bins = 360 / PATCH.bearingBinDeg, area = new Float64Array(bins), sx = new Float64Array(bins), sy = new Float64Array(bins);
  const P = s.positions, I = s.indices;
  for (let i = 0; i + 2 < I.length; i += 3) {
    if (s.triClass[i / 3] === CLASS_CODE.opening) continue;
    const n = normal(P, I[i], I[i + 1], I[i + 2]);
    if (n[3] < 1e-6 || Math.abs(n[1]) > 0.35) continue;
    for (const sign of [1, -1]) {
      const b = (Math.atan2(sign * n[0], -sign * n[2]) * 180 / Math.PI + 360) % 360, k = Math.floor(b / PATCH.bearingBinDeg) % bins;
      area[k] += n[3] / 2; sx[k] += n[3] * Math.sin(b * Math.PI / 180); sy[k] += n[3] * Math.cos(b * Math.PI / 180);
    }
  }
  const order = [...area.keys()].filter(k => area[k] >= PATCH.minBearingAreaM2).sort((a, b) => area[b] - area[a]), out: number[] = [];
  for (const k of order) {
    const b = (Math.atan2(sx[k], sy[k]) * 180 / Math.PI + 360) % 360;
    if (!out.some(o => bearingDelta(o, b) < 12)) out.push(b);
  }
  return out;
}

/** Unit normal and twice the area of a triangle: [nx, ny, nz, 2A]. */
function normal(P: ArrayLike<number>, a: number, b: number, c: number): [number, number, number, number] {
  const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1e-12;
  return [nx / l, ny / l, nz / l, l];
}

/** Largest all-true rectangle meeting the minimum sides: [col0, col1, row0, row1] inclusive, or null. */
export function largestRectangle(ok: Uint8Array, nu: number, nv: number, minCells: number): [number, number, number, number] | null {
  const h = new Int32Array(nu + 1);
  let best = 0, out: [number, number, number, number] | null = null;
  const stack = new Int32Array(nu + 1);
  for (let v = 0; v < nv; v++) {
    for (let u = 0; u < nu; u++) h[u] = ok[v * nu + u] ? h[u] + 1 : 0;
    let top = 0;
    for (let u = 0; u <= nu; u++) {
      const cur = u < nu ? h[u] : 0;
      while (top && h[stack[top - 1]] >= cur) {
        const hh = h[stack[--top]], left = top ? stack[top - 1] + 1 : 0, w = u - left;
        if (hh >= minCells && w >= minCells && hh * w > best) { best = hh * w; out = [left, u - 1, v - hh + 1, v]; }
      }
      stack[top++] = u;
    }
  }
  return out;
}

/** Every blank patch of a model, largest first. Positions are glTF style: +X east, +Y up, +Z south, metres. */
export function blankPatches(s: ElevationSoup, bearings: readonly number[] = wallBearings(s)): BlankPatch[] {
  const P = s.positions, I = s.indices, nTri = I.length / 3, all: BlankPatch[] = [];
  const N = new Float32Array(nTri * 3);
  for (let t = 0; t < nTri; t++) { const n = normal(P, I[t * 3], I[t * 3 + 1], I[t * 3 + 2]); N[t * 3] = n[0]; N[t * 3 + 1] = n[1]; N[t * 3 + 2] = n[2]; }
  let y0 = Infinity, y1 = -Infinity;
  for (let i = 1; i < P.length; i += 3) { y0 = Math.min(y0, P[i]); y1 = Math.max(y1, P[i]); }
  y0 = Math.max(y0, 0);
  for (const bearing of bearings) {
    const r = bearing * Math.PI / 180, nx = Math.sin(r), nz = -Math.cos(r), tx = -nz, tz = nx; // facing direction and the axis along the wall
    let u0 = Infinity, u1 = -Infinity;
    for (let i = 0; i < P.length; i += 3) { const u = P[i] * tx + P[i + 2] * tz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); }
    const cell = Math.max(PATCH.cellM, Math.sqrt((u1 - u0) * (y1 - y0) / PATCH.maxCells)), nu = Math.ceil((u1 - u0) / cell) + 1, nv = Math.ceil((y1 - y0) / cell) + 1;
    if (!(nu * cell >= PATCH.minSideM && nv * cell >= PATCH.minSideM)) continue;
    const depth = new Float32Array(nu * nv).fill(-Infinity), cls = new Uint8Array(nu * nv), square = new Uint8Array(nu * nv);
    for (let t = 0; t < nTri; t++) {
      const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
      const au = (P[a] * tx + P[a + 2] * tz - u0) / cell, bu = (P[b] * tx + P[b + 2] * tz - u0) / cell, cu = (P[c] * tx + P[c + 2] * tz - u0) / cell;
      const av = (P[a + 1] - y0) / cell, bv = (P[b + 1] - y0) / cell, cv = (P[c + 1] - y0) / cell;
      const den = (bv - cv) * (au - cu) + (cu - bu) * (av - cv);
      if (Math.abs(den) < 1e-9) continue;
      const facing = Math.abs(N[t * 3] * nx + N[t * 3 + 2] * nz), upright = Math.abs(N[t * 3 + 1]) < 0.35, opening = s.triClass[t] === CLASS_CODE.opening;
      const code = opening ? CLASS_CODE.opening : upright && facing > 0.6 ? s.triClass[t] : 0;
      const ad = P[a] * nx + P[a + 2] * nz, bd = P[b] * nx + P[b + 2] * nz, cd = P[c] * nx + P[c + 2] * nz;
      // A window narrower than a cell still counts: openings are drawn half a cell fat.
      const fat = opening ? 0.5 : 0;
      const lu = Math.max(0, Math.floor(Math.min(au, bu, cu) - fat)), hu = Math.min(nu - 1, Math.floor(Math.max(au, bu, cu) + fat)), lv = Math.max(0, Math.floor(Math.min(av, bv, cv) - fat)), hv = Math.min(nv - 1, Math.floor(Math.max(av, bv, cv) + fat));
      for (let v = lv; v <= hv; v++) for (let u = lu; u <= hu; u++) {
        const pu = u + 0.5, pv = v + 0.5, l1 = ((bv - cv) * (pu - cu) + (cu - bu) * (pv - cv)) / den, l2 = ((cv - av) * (pu - cu) + (au - cu) * (pv - cv)) / den, l3 = 1 - l1 - l2;
        if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
        const d = l1 * ad + l2 * bd + l3 * cd, k = v * nu + u;
        // Window sheets lie on their wall, some a few millimetres behind it: an opening wins ties up to 3 cm.
        if (d + (opening ? 0.03 : 0) > depth[k]) { depth[k] = d; cls[k] = code; square[k] = facing > 0.9 ? 1 : 0; }
      }
    }
    for (const kind of [CLASS_CODE.wall, CLASS_CODE.panel]) {
      const ok = new Uint8Array(nu * nv);
      for (let v = 0; v < nv; v++) for (let u = 0; u < nu; u++) {
        const k = v * nu + u;
        if (cls[k] !== kind) continue;
        if (u && cls[k - 1] && Math.abs(depth[k] - depth[k - 1]) > PATCH.stepM) continue;
        if (v && cls[k - nu] && Math.abs(depth[k] - depth[k - nu]) > PATCH.stepM) continue;
        ok[k] = 1;
      }
      for (let n = 0; n < PATCH.perBearing; n++) {
        const q = largestRectangle(ok, nu, nv, Math.ceil(PATCH.minSideM / cell));
        if (!q) break;
        const [c0, c1, r0, r1] = q, widthM = (c1 - c0 + 1) * cell, heightM = (r1 - r0 + 1) * cell;
        let front = 0;
        for (let v = r0; v <= r1; v++) { for (let u = c0; u <= c1; u++) front += square[v * nu + u]; ok.fill(0, v * nu + c0, v * nu + c1 + 1); }
        if (widthM * heightM < PATCH.minAreaM2) break;
        // Mostly walls seen slantwise: they are measured from the direction they face.
        if (front < 0.6 * (c1 - c0 + 1) * (r1 - r0 + 1)) continue;
        const cu = (c0 + c1 + 1) / 2, cv = (r0 + r1 + 1) / 2, d = depth[Math.floor(cv) * nu + Math.floor(cu)], u = u0 + cu * cell;
        all.push({bearingDeg: Math.round(bearing * 10) / 10, widthM: +widthM.toFixed(1), heightM: +heightM.toFixed(1), areaM2: Math.round(widthM * heightM), bottomM: +(y0 + r0 * cell).toFixed(1),
          centre: [+(u * tx + d * nx).toFixed(1), +(y0 + cv * cell).toFixed(1), +(u * tz + d * nz).toFixed(1)]});
      }
    }
  }
  // The same wall seen from two neighbouring directions is one patch: keep the larger.
  all.sort((a, b) => b.areaM2 - a.areaM2);
  const out: BlankPatch[] = [];
  for (const p of all) if (!out.some(o => bearingDelta(o.bearingDeg, p.bearingDeg) < 50 && Math.hypot(o.centre[0] - p.centre[0], o.centre[2] - p.centre[2]) < Math.max(o.widthM, p.widthM) / 2 && Math.abs(o.centre[1] - p.centre[1]) < Math.max(o.heightM, p.heightM) / 2)) out.push(p);
  return out;
}
