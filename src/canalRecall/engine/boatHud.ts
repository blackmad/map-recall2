// The skipper's own boat in the first-person canal view (David 2026-12-18: "a bit of the view this guy driving the
// boat would have ... a bit of the steering console, a bit of the boat tip"). Modelled on a small self-drive rental
// sloop (an Eco Boats-style electric sloep): white interior, cream gunwale, dark green hull, a pedestal console with a
// black wheel in front of the skipper. Drawn by the bike's layer (engine/bikeHudLayer.ts) in its own small scene
// after the world, so quays and bridges never clip into it.
//
// Unlike the bike, the boat is drawn at its true size around the eye (no lift, no push): the bow is metres ahead and
// already in frame, so a lens change or a look down shows more or less of the boat as it would from the helm. Only
// the console is placed a little forward and up of a real one, so the top of the wheel shows above the frame edge.
//
// Body space as bikeHud.ts: x right, y up, -z along the heading, the eye at the origin (FPS_EYE_HEIGHT_M over the water).

import { disc, tube, type MeshArrays, type V3 } from './bikeHud';

/** `?boatHud=0` turns the first-person boat off (and `window.__canalRecallBoatHud = false`). Default on. */
export function boatHudFromQuery(search: string, global?: unknown): boolean {
  if (global === false) return false;
  try { return new URLSearchParams(search).get('boatHud') !== '0'; } catch { return true; }
}

/** Linear colours (no textures). */
export const BOAT_HUD_COLOURS = {
  gunwale: [0.62, 0.55, 0.4] as V3,
  interior: [0.78, 0.78, 0.75] as V3,
  floor: [0.42, 0.43, 0.42] as V3,
  hull: [0.015, 0.07, 0.04] as V3,
  fender: [0.25, 0.26, 0.27] as V3,
  console: [0.8, 0.8, 0.77] as V3,
  panel: [0.03, 0.03, 0.035] as V3,
  wheel: [0.04, 0.04, 0.045] as V3,
  chrome: [0.7, 0.72, 0.75] as V3,
};

// ---- dimensions (metres, body space) ----

/** Gunwale top under the eye at the helm, and how much it rises (sheer) toward the bow. */
export const BOAT_HUD_GUNWALE_Y = -1.25;
export const BOAT_HUD_SHEER_M = 0.18;
/** The cockpit floor under the eye. */
export const BOAT_HUD_FLOOR_Y = -1.62;
/** Half the beam at its widest, and the stern / shoulder / bow tip along the heading. */
export const BOAT_HUD_HALF_BEAM = 1.05;
export const BOAT_HUD_STERN_Z = 0.8;
export const BOAT_HUD_SHOULDER_Z = -1.6;
export const BOAT_HUD_BOW_Z = -4.9;
/** The foredeck starts here (a short white deck over the bow, which carries the eye to the tip). */
export const BOAT_HUD_FOREDECK_Z = -3.9;
/** The wheel hub, its axis (toward the skipper, tilted up), rim radius. */
export const BOAT_HUD_WHEEL_HUB: V3 = [0, -0.72, -1.12];
export const BOAT_HUD_WHEEL_AXIS: V3 = (() => { const v: V3 = [0, 0.62, 0.78]; const l = Math.hypot(...v); return [0, v[1] / l, v[2] / l]; })();
export const BOAT_HUD_WHEEL_R = 0.17;
/** How far the wheel turns per radian of the bars' eased steer (bikeHud.ts motion, ±BIKE_HUD_MAX_STEER): a helm turns more. */
export const BOAT_HUD_WHEEL_TURN = 3;

/** Half the beam at `z` (0 behind the stern and past the bow): parallel sides, then a rounded taper to the tip. */
export function boatHalfBeam(z: number): number {
  if (z > BOAT_HUD_STERN_Z || z < BOAT_HUD_BOW_Z) return 0;
  if (z >= BOAT_HUD_SHOULDER_Z) return BOAT_HUD_HALF_BEAM;
  const t = (BOAT_HUD_SHOULDER_Z - z) / (BOAT_HUD_SHOULDER_Z - BOAT_HUD_BOW_Z);
  return BOAT_HUD_HALF_BEAM * Math.sqrt(Math.max(0, 1 - t * t));
}
/** The gunwale top at `z` (rising toward the bow). */
export function boatGunwaleY(z: number): number {
  const t = Math.max(0, Math.min(1, (BOAT_HUD_SHOULDER_Z - z) / (BOAT_HUD_SHOULDER_Z - BOAT_HUD_BOW_Z)));
  return BOAT_HUD_GUNWALE_Y + BOAT_HUD_SHEER_M * t * t;
}

// ---- mesh helpers ----

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A flat triangle facing `facing` (its winding flipped to match, so front-face culling keeps it). */
function face(m: MeshArrays, a: V3, b: V3, c: V3, facing: V3, col: V3): void {
  const raw = cross(sub(b, a), sub(c, a));
  if (Math.hypot(...raw) < 1e-9) return; // a sliver where the sides meet at the tip
  let n = norm(raw);
  if (dot(n, facing) < 0) { [b, c] = [c, b]; n = mul(n, -1); }
  m.positions.push(...a, ...b, ...c);
  m.normals.push(...n, ...n, ...n);
  m.colors.push(...col, ...col, ...col);
}
function quad(m: MeshArrays, a: V3, b: V3, c: V3, d: V3, facing: V3, col: V3): void {
  face(m, a, b, c, facing, col);
  face(m, a, c, d, facing, col);
}

/** The stations along the hull (stern to bow tip), denser at the taper. */
function stations(): number[] {
  const out: number[] = [BOAT_HUD_STERN_Z, 0, -0.8, BOAT_HUD_SHOULDER_Z];
  const n = 8;
  for (let i = 1; i <= n; i++) out.push(BOAT_HUD_SHOULDER_Z + (BOAT_HUD_BOW_Z - BOAT_HUD_SHOULDER_Z) * (1 - (1 - i / n) ** 1.4));
  return out;
}

/**
 * The boat in body space. `hull`: gunwales, inner sides, floor, foredeck, the dark hull band and fender seen over the
 * bow, and the console; `wheel`: rim, spokes and hub, modelled about the origin (the layer places it at
 * BOAT_HUD_WHEEL_HUB and turns it about BOAT_HUD_WHEEL_AXIS).
 */
export function boatHudGeometry(): { hull: MeshArrays; wheel: MeshArrays } {
  const C = BOAT_HUD_COLOURS;
  const hull: MeshArrays = { positions: [], normals: [], colors: [] };
  const wheel: MeshArrays = { positions: [], normals: [], colors: [] };
  const zs = stations();
  const rail = 0.1, band = 0.16, fender = 0.05, up: V3 = [0, 1, 0];
  for (const s of [-1, 1]) {
    for (let i = 0; i + 1 < zs.length; i++) {
      const z0 = zs[i], z1 = zs[i + 1];
      const w0 = boatHalfBeam(z0), w1 = boatHalfBeam(z1);
      const y0 = boatGunwaleY(z0), y1 = boatGunwaleY(z1);
      // Outward at this panel: the side's normal in plan (the taper turns it forward).
      const outward: V3 = norm([s * Math.abs(z1 - z0), 0, -(w0 - w1)]);
      const inward = mul(outward, -1);
      const ri0 = Math.max(0, w0 - rail), ri1 = Math.max(0, w1 - rail);
      // Cream gunwale cap.
      quad(hull, [s * w0, y0, z0], [s * w1, y1, z1], [s * ri1, y1, z1], [s * ri0, y0, z0], up, C.gunwale);
      // Dark green hull band and grey fender just under the cap, outside (seen over the bow and on a look aside).
      quad(hull, [s * w0, y0, z0], [s * w1, y1, z1], [s * w1, y1 - band, z1], [s * w0, y0 - band, z0], outward, C.hull);
      const f0 = w0 + 0.025 * Math.min(1, w0 * 4), f1 = w1 + 0.025 * Math.min(1, w1 * 4);
      quad(hull, [s * f0, y0 - band, z0], [s * f1, y1 - band, z1], [s * f1, y1 - band - fender, z1], [s * f0, y0 - band - fender, z0], outward, C.fender);
      quad(hull, [s * w0, y0 - band, z0], [s * w1, y1 - band, z1], [s * f1, y1 - band, z1], [s * f0, y0 - band, z0], up, C.fender);
      if (z1 >= BOAT_HUD_FOREDECK_Z) {
        // White inner side, down to the floor.
        quad(hull, [s * ri0, y0, z0], [s * ri1, y1, z1], [s * ri1 * 0.92, BOAT_HUD_FLOOR_Y, z1], [s * ri0 * 0.92, BOAT_HUD_FLOOR_Y, z0], inward, C.interior);
        // Floor, centreline to the side.
        quad(hull, [0, BOAT_HUD_FLOOR_Y, z0], [0, BOAT_HUD_FLOOR_Y, z1], [s * ri1 * 0.92, BOAT_HUD_FLOOR_Y, z1], [s * ri0 * 0.92, BOAT_HUD_FLOOR_Y, z0], up, C.floor);
      } else {
        // Foredeck: white, from the centreline to the gunwale cap.
        quad(hull, [0, y0 + 0.01, z0], [0, y1 + 0.01, z1], [s * ri1, y1, z1], [s * ri0, y0, z0], up, C.interior);
      }
    }
  }
  // The foredeck's aft edge: a white bulkhead from the deck down to the floor.
  const fz = BOAT_HUD_FOREDECK_Z, fw = boatHalfBeam(fz) - rail, fy = boatGunwaleY(fz);
  quad(hull, [-fw, fy, fz], [fw, fy, fz], [fw * 0.92, BOAT_HUD_FLOOR_Y, fz], [-fw * 0.92, BOAT_HUD_FLOOR_Y, fz], [0, 0, 1], C.interior);
  // Console: a tapered white pedestal from the floor to a sloped top under the wheel, a black instrument panel on it.
  const back = -0.9, front = -1.38, topBack = -0.9, topFront = -0.78, wb = 0.3, wt = 0.26;
  const P = {
    bl: [-wb, BOAT_HUD_FLOOR_Y, back] as V3, br: [wb, BOAT_HUD_FLOOR_Y, back] as V3,
    fl: [-wb, BOAT_HUD_FLOOR_Y, front] as V3, fr: [wb, BOAT_HUD_FLOOR_Y, front] as V3,
    tbl: [-wt, topBack, back] as V3, tbr: [wt, topBack, back] as V3,
    tfl: [-wt, topFront, front] as V3, tfr: [wt, topFront, front] as V3,
  };
  quad(hull, P.bl, P.br, P.tbr, P.tbl, [0, 0, 1], C.console);
  quad(hull, P.bl, P.tbl, P.tfl, P.fl, [-1, 0, 0], C.console);
  quad(hull, P.br, P.fr, P.tfr, P.tbr, [1, 0, 0], C.console);
  quad(hull, P.tbl, P.tbr, P.tfr, P.tfl, [0, 1, 0.3], C.console);
  // The dark instrument panel, inset on the top.
  const topN = norm(cross(sub(P.tbr, P.tbl), sub(P.tfl, P.tbl)));
  const lift = (p: V3, k: number): V3 => add(p, mul(topN, k));
  const inset = (a: V3, b: V3, t: number): V3 => add(a, mul(sub(b, a), t));
  const pl = inset(P.tbl, P.tfr, 0.14), pr = inset(P.tbr, P.tfl, 0.14), ql = inset(P.tfl, P.tbr, 0.12), qr = inset(P.tfr, P.tbl, 0.12);
  quad(hull, lift(pl, 0.004), lift(pr, 0.004), lift(qr, 0.004), lift(ql, 0.004), [0, 1, 0.3], C.panel);
  // Wheel shaft from the panel to the hub, and a throttle lever on the right.
  tube(hull, [add(BOAT_HUD_WHEEL_HUB, mul(BOAT_HUD_WHEEL_AXIS, -0.12)), BOAT_HUD_WHEEL_HUB], 0.018, C.chrome, 6);
  const lever: V3 = [0.2, topBack + (topFront - topBack) * 0.5 + 0.02, (back + front) / 2];
  tube(hull, [lever, add(lever, [0, 0.13, 0.04])], 0.008, C.chrome, 4);
  tube(hull, [add(lever, [0, 0.13, 0.04]), add(lever, [0, 0.17, 0.05])], 0.016, C.panel, 6);
  disc(hull, add(lever, [0, 0.17, 0.05]), [0, 1, 0.3], 0.016, C.panel, 6);

  // Wheel about the origin, axis +z (the layer turns +z onto BOAT_HUD_WHEEL_AXIS): rim, three spokes, hub cap.
  const R = BOAT_HUD_WHEEL_R, steps = 18;
  const rim: V3[] = [];
  for (let i = 0; i <= steps; i++) { const a = (i / steps) * Math.PI * 2; rim.push([Math.cos(a) * R, Math.sin(a) * R, 0]); }
  tube(wheel, rim, 0.016, C.wheel, 6);
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + (k * Math.PI * 2) / 3;
    tube(wheel, [[0, 0, 0.01], [Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95, 0]], 0.009, C.wheel, 4);
  }
  tube(wheel, [[0, 0, -0.02], [0, 0, 0.03]], 0.035, C.wheel, 8);
  disc(wheel, [0, 0, 0.03], [0, 0, 1], 0.035, C.chrome, 8);
  return { hull, wheel };
}
