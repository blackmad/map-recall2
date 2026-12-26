// First-person riding camera (issue #171, lane fps-camera-20261109). Pure maths: no three.js, no DOM.
//
// The engine's camera is MapLibre's model (centre, zoom, bearing, pitch, fov; ownMap/mapCamera.ts cameraFrame): the
// eye sits `distance` metres from the centre along the view, `distance = focal * metresPerPixel`. A first-person eye
// is that same model with a long, almost level view: at pitch P (degrees from straight down) the eye is
// `distance * cos(P)` above the centre's ground and `distance * sin(P)` behind it. Choosing the distance so the height
// is EYE_HEIGHT_M and the horizontal offset puts the eye on the rider gives the whole pose in the existing fields, so
// every consumer that reads the camera (labels, ground residency, ring planning, the host's projection matrix) keeps
// working unchanged. Only the pose maths lives here; ownWorldView.ts applies it and engine/cameraMap.ts takes the
// near-plane and far-plane options it needs.

import { DEFAULT_FOV_DEG, EARTH_RADIUS, MAX_PITCH_DEG } from '../ownMap/mapCamera';
import { urlParams } from '../urlParams';

/** The first lane's eye (issue #171: a pedestrian's 1.6 m) and lens (72 deg); `?fpsEye=1.6&fpsFov=72` brings them back. */
export const FPS_EYE_HEIGHT_LEGACY_M = 1.6;
export const FPS_FOV_LEGACY_DEG = 72;
/**
 * Eye height over the road, metres: seated on an upright Amsterdam bike. Lane fps-view-20261128 blind-judged eye
 * 1.6/1.75/1.8 x fov 72/65/60 at three streets ("which feels like riding a bike here"): the top picks were
 * 1.8/65 (Valkenburgerstraat), 1.6/72 (Prinsengracht), 1.8/72 (Hartenstraat); runners-up 1.75/60, 1.6/65, 1.8/60.
 * Eye 1.8 won two of three; fov 65 sits mid-way between the picks and the runners-up.
 */
export const FPS_EYE_HEIGHT_M = 1.8;
/** Vertical field of view, degrees (see FPS_EYE_HEIGHT_M; 72 made the rider feel small, the user 2026-11-28). */
export const FPS_FOV_DEG = 65;
/** Zoom inside the first-person view changes the lens within these bounds, degrees, and never leaves the view. */
export const FPS_ZOOM_FOV_MIN_DEG = 50;
export const FPS_ZOOM_FOV_MAX_DEG = 80;
/** Degrees of fov per natural-log unit of the game's zoom factor (a mouse-wheel notch is ~2.4 deg, a 1.25x step ~2.2). */
export const FPS_ZOOM_FOV_PER_LOG = 10;
/** The view looks this far below the horizon, degrees ("slight forward pitch"); pitch = 90 - this, capped by the map's ceiling. */
export const FPS_LOOK_DOWN_DEG = 5;
/** Near plane = eye-to-centre distance / this (the chase view's is 50: 0.37 m here, which clips a wall at arm's length). */
export const FPS_NEAR_DIVISOR = 120;
/**
 * The near plane with no wall at arm's length: four times as far, 0.69 m. The depth buffer's steps grow with
 * distance^2 / near, so this is what tells a window frame from the pane a millimetre behind it: 1.2 mm a step at 60 m
 * with the near plane at 0.17 m, 0.3 mm at 0.69 m (feedback d8fff53b, 7fae2c25: walls that flicker).
 */
export const FPS_NEAR_DIVISOR_OPEN = 30;
/** The divisor for a frame: `wallWithin(reachM)` says whether a building stands that close to the eye. `?fpsNear=1`: always the close one. */
export function fpsNearDivisor(distanceM: number, reachM: (nearM: number) => number, wallWithin: (reachM: number) => boolean, open = true): number {
  return open && !wallWithin(0.2 + reachM(distanceM / FPS_NEAR_DIVISOR_OPEN)) ? FPS_NEAR_DIVISOR_OPEN : FPS_NEAR_DIVISOR;
}
/** The far plane never passes this many metres: a level view's horizon would otherwise ask for kilometres of depth range. */
export const FPS_FAR_CAP_M = 2500;
/** Yaw smoothing time constant, seconds (a light low-pass on the heading; the chase view's dead band would lag a steer). */
export const FPS_YAW_TAU_S = 0.12;
/** Head bob: vertical amplitude, metres, and its stride length per cycle (off unless asked for). */
export const FPS_BOB_AMPLITUDE_M = 0.025;
export const FPS_BOB_STRIDE_M = 2.4;

export interface FpsPoseInput {
  /** The rider, [lng, lat]. */
  rider: readonly [number, number];
  /** Heading, degrees clockwise from north. */
  bearingDeg: number;
  /** Viewport height in CSS px (the focal length is `0.5 * height / tan(fov / 2)`). */
  viewportHeightPx: number;
  eyeHeightM?: number;
  fovDeg?: number;
  lookDownDeg?: number;
  /** Move the eye back along the heading (eye clearance, metres; the eye still looks along the heading). */
  backM?: number;
  /** Extra eye height, metres (head bob). */
  bobM?: number;
  maxPitchDeg?: number;
}

export interface FpsPose {
  center: [number, number];
  zoom: number;
  bearing: number;
  pitch: number;
  fovDeg: number;
  /** The pose's eye-to-centre distance, metres (near plane = distance / fpsNearDivisor). */
  distanceM: number;
  /** The eye's position and height over the rider's ground, for the clearance probe. */
  eye: { lngLat: [number, number]; heightM: number };
}

const M_LAT = 111_320;
const mLng = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);

/** MapLibre zoom whose metres-per-pixel at `lat` is `mpp` (inverse of ownMap/mapCamera.ts metresPerPixel). */
export function zoomForMetresPerPixel(mpp: number, lat: number): number {
  return Math.log2((2 * Math.PI * EARTH_RADIUS * Math.cos(lat * Math.PI / 180)) / (512 * mpp));
}

/** The camera fields that put the eye `eyeHeightM` over `rider` (shifted back by `backM`) looking along `bearingDeg`. */
export function fpsPose(input: FpsPoseInput): FpsPose {
  const fovDeg = input.fovDeg ?? FPS_FOV_DEG;
  const eyeH = (input.eyeHeightM ?? FPS_EYE_HEIGHT_M) + (input.bobM ?? 0);
  const maxPitch = input.maxPitchDeg ?? MAX_PITCH_DEG;
  const pitch = Math.min(maxPitch, 90 - (input.lookDownDeg ?? FPS_LOOK_DOWN_DEG));
  const p = pitch * Math.PI / 180;
  const b = input.bearingDeg * Math.PI / 180;
  const distance = eyeH / Math.cos(p);
  const [lng, lat] = input.rider;
  const eyeLngLat: [number, number] = [lng - Math.sin(b) * (input.backM ?? 0) / mLng(lat), lat - Math.cos(b) * (input.backM ?? 0) / M_LAT];
  // The centre is where the camera model's view axis meets the centre's ground: `distance * sin(P)` ahead of the eye.
  const ahead = distance * Math.sin(p);
  const center: [number, number] = [eyeLngLat[0] + Math.sin(b) * ahead / mLng(lat), eyeLngLat[1] + Math.cos(b) * ahead / M_LAT];
  const focal = 0.5 * Math.max(1, input.viewportHeightPx) / Math.tan(fovDeg * Math.PI / 360);
  return {
    center, zoom: zoomForMetresPerPixel(distance / focal, lat), bearing: input.bearingDeg, pitch, fovDeg, distanceM: distance,
    eye: { lngLat: eyeLngLat, heightM: eyeH },
  };
}

/** Wrap an angle in degrees to (-180, 180]. */
export function wrapDeg(a: number): number { return ((((a + 180) % 360) + 360) % 360) - 180; }

/** One low-pass step of the heading (degrees) toward `target`, frame-rate independent, along the short way round. */
export function stepFpsYaw(current: number | null, target: number, dtS: number, tau = FPS_YAW_TAU_S): number {
  if (current == null || !Number.isFinite(current) || !(dtS > 0)) return target;
  const k = 1 - Math.exp(-Math.min(dtS, 0.25) / tau);
  const d = wrapDeg(target - current);
  return Math.abs(d) < 0.01 ? target : wrapDeg(current + d * k);
}

/** Vertical head-bob offset, metres, for `distanceM` ridden (two steps per stride), fading out at rest. */
export function headBobM(distanceM: number, speedMs: number, amplitudeM = FPS_BOB_AMPLITUDE_M, strideM = FPS_BOB_STRIDE_M): number {
  if (!(amplitudeM > 0) || !(speedMs > 0.2)) return 0;
  const fade = Math.min(1, speedMs / 3);
  return Math.sin((2 * Math.PI * distanceM) / strideM) * amplitudeM * fade;
}

/** Metres to move the eye back, trying 0, 0.25 ... maxBackM, until `inside(back)` is false; null when it never clears. */
export function clearBackM(inside: (backM: number) => boolean, maxBackM = 3, stepM = 0.25): number | null {
  for (let back = 0; back <= maxBackM + 1e-9; back += stepM) if (!inside(back)) return back;
  return null;
}

/**
 * Where the eye stands when the rider is inside a building footprint (feedback cd7407dc, Prinseneiland: riding fast
 * at a facade, the bike's corridor, a few metres wider than the street, carried it 2.5 m into pand 0363100012177052;
 * the eye could not back out along the heading, so the whole building was ghosted and only a lintel and a pier stayed
 * solid). Walk from the rider towards the road centreline it rides (`toward`) in `stepM` steps and return the first
 * point whose eye is clear, or null when none is before the centreline (a covered passage: the street itself runs
 * under the building, which is then ghosted as before).
 */
export function clearTowardRoad(
  rider: readonly [number, number], toward: readonly [number, number], inside: (at: [number, number]) => boolean, stepM = 0.25,
): [number, number] | null {
  const kx = mLng(rider[1]);
  const dx = (toward[0] - rider[0]) * kx, dy = (toward[1] - rider[1]) * M_LAT, length = Math.hypot(dx, dy);
  if (!(length > 0)) return null;
  for (let m = stepM; m <= length + 1e-9; m += stepM) {
    const at: [number, number] = [rider[0] + dx * (m / length) / kx, rider[1] + dy * (m / length) / M_LAT];
    if (!inside(at)) return at;
  }
  return null;
}

/** Whether the first-person view is requested: `?cam=fps` (else the stored/keyed choice, `stored`). */
export function fpsRequested(search: string, stored: string | null): boolean {
  return camViewRequested(search, stored) === 'fps';
}

/**
 * The rider camera the V key cycles (David 2026-12-11, "easily toggle FPS mode and close-3rd person mode"): the
 * chase camera, a close chase (low, a few metres behind the rider), and first person. `?cam=chase|close|fps`, else
 * the stored choice, else `fallback` (phoneCamDefault).
 */
export const CAM_VIEWS = ['chase', 'close', 'fps'] as const;
export type CamView = typeof CAM_VIEWS[number];
export function camViewRequested(search: string, stored: string | null, fallback: CamView = 'chase'): CamView {
  const q = urlParams(search).get('cam');
  const ok = (v: string | null): v is CamView => !!v && (CAM_VIEWS as readonly string[]).includes(v);
  return ok(q) ? q : ok(stored) ? stored : fallback;
}
/** The next view on V: chase → close → fps → chase. */
export function nextCamView(v: CamView): CamView { return CAM_VIEWS[(CAM_VIEWS.indexOf(v) + 1) % CAM_VIEWS.length]; }
/** Close chase: the chase camera's base pitch (degrees; chase is 60) and extra zoom (log2: +1 halves the distance). */
export const CLOSE_CHASE_PITCH_DEG = 74;
export const CLOSE_CHASE_ZOOM_EXTRA = 1.6;

/**
 * The close chase on a phone (David 2026-12-26: the overhead view does not show how the game looks, "either FPS or 3rd
 * person"). The two map-style chase views measure their distance in screen widths: on a 390 px screen they stand about
 * four times as far off as on a desktop, over the roofs, and their 37 deg lens is 18 deg wide on an upright phone. So a
 * phone's close view is placed in metres, with the first-person pose moved back and up behind the rider. Upright, the
 * bike stands at 66-77 % of the height, above the touch buttons; 5.5 m up is under most street trees (9 m is in them).
 */
export interface FollowLens { eyeHeightM: number; backM: number; fovDeg: number; lookDownDeg: number }
/** What is ridden: a real-size bike, the 9 m canal boat, or the 33 m IJ ferry. */
export type FollowVehicle = 'bike' | 'boat' | 'ferry';
const FOLLOW_STAND: Record<FollowVehicle, { eyeHeightM: number; backM: number }> = {
  bike: { eyeHeightM: 5.5, backM: 10 }, boat: { eyeHeightM: 5.2, backM: 13 }, ferry: { eyeHeightM: 13, backM: 34 },
};
export function followLens(aspect: number, vehicle: FollowVehicle = 'bike'): FollowLens {
  return { ...FOLLOW_STAND[vehicle], ...(aspect < 1 ? (vehicle === 'bike' ? { fovDeg: 80, lookDownDeg: 5 } : { fovDeg: 65, lookDownDeg: 8 }) : { fovDeg: 45, lookDownDeg: 12 }) };
}
/**
 * Another stand to try on a phone: `?follow=<height>,<back>,<lens>,<look down>[,<turn>]`, metres and degrees; `turn` looks
 * that far right (left when negative) of the way ahead. Null when absent or out of bounds.
 */
export function followFromQuery(search: string): (FollowLens & { turnDeg: number }) | null {
  const q = urlParams(search).get('follow');
  if (!q) return null;
  const [eyeHeightM, backM, fovDeg, lookDownDeg, turnDeg = 0] = q.split(',').map(Number);
  const within = (v: number, lo: number, hi: number) => Number.isFinite(v) && v >= lo && v <= hi;
  return within(eyeHeightM, 1, 60) && within(backM, 1, 80) && within(fovDeg, 30, 100) && within(lookDownDeg, -20, 60) && within(turnDeg, -60, 60)
    ? { eyeHeightM, backM, fovDeg, lookDownDeg, turnDeg } : null;
}

/** The eye's height `backM` behind the rider: the lens's own at full distance, the rider's eye when a wall leaves no room. */
export function followEyeHeightM(lens: FollowLens, backM: number): number {
  const share = Math.max(0, Math.min(1, backM / lens.backM));
  return FPS_EYE_HEIGHT_M + (lens.eyeHeightM - FPS_EYE_HEIGHT_M) * share;
}
/** Yaw smoothing behind the rider, seconds: slower than the rider's own head, so the bike is seen to lean into a turn. */
export const FOLLOW_YAW_TAU_S = 0.3;
/** Nearer than this the bike is not drawn: a wall has pushed the eye onto the rider. */
export const FOLLOW_HIDE_RIDER_M = 2;
/** How far the eye eases back out once a wall no longer pushes it in, metres a second. */
export const FOLLOW_OUT_M_S = 4;

/** The farthest the eye can stand behind the rider, up to `maxBackM`, with no wall on the way; 0 when one is at once behind. */
export function followBackM(inside: (backM: number) => boolean, maxBackM: number, stepM = 0.5): number {
  let clear = 0;
  for (let back = stepM; back <= maxBackM + 1e-9; back += stepM) { if (inside(back)) return clear; clear = back; }
  return maxBackM;
}

/** How far aside the eye may step, metres (the bike then stands about 95 px off the middle of a phone's screen), and how fast it returns. */
export const FOLLOW_SIDE_MAX_M = 1;
export const FOLLOW_SIDE_M_S = 1;
/** Room worth stepping aside another half metre for. */
const FOLLOW_SIDE_GAIN_M = 0.5;

/**
 * The step aside with the most room behind the rider, the smallest one first. `roomAt(shift)` is followBackM there;
 * `heldM` is the step still held from the last frame (easing back), kept while it has full room.
 */
export function followSide(roomAt: (shiftM: number) => number, fullM: number, heldM = 0): { shiftM: number; roomM: number } {
  const held = Math.min(FOLLOW_SIDE_MAX_M, Math.max(0, heldM));
  let best = { shiftM: held, roomM: roomAt(held) };
  for (let shift = held + 0.25; best.roomM < fullM && shift <= FOLLOW_SIDE_MAX_M + 1e-9; shift += 0.25) {
    const roomM = roomAt(shift);
    if (roomM >= best.roomM + FOLLOW_SIDE_GAIN_M) best = { shiftM: shift, roomM };
  }
  return best;
}
/** The point `m` metres from `at` towards `to`, or `to` when it is nearer. */
export function stepToward(at: readonly [number, number], to: readonly [number, number], m: number): [number, number] {
  const length = Math.hypot((to[0] - at[0]) * mLng(at[1]), (to[1] - at[1]) * M_LAT);
  const t = length > 0 ? Math.min(1, m / length) : 0;
  return [at[0] + (to[0] - at[0]) * t, at[1] + (to[1] - at[1]) * t];
}

/** The longest short side of a phone's screen, CSS px (the largest iPhone is 440; the smallest iPad is 744). */
export const PHONE_SHORT_SIDE_PX = 500;
type ScreenOf = { matchMedia?: (q: string) => { matches: boolean }; screen?: { width: number; height: number } };
export function isPhoneScreen(w: ScreenOf = globalThis as never): boolean {
  try { return !!w.screen && Math.min(w.screen.width, w.screen.height) <= PHONE_SHORT_SIDE_PX && !!w.matchMedia?.('(pointer: coarse)')?.matches; } catch { return false; }
}
/**
 * The view a phone opens in when its rider never chose one. Still the high chase until the low view's memory and frame
 * times are measured on a real iPhone; set to 'close' then. `?phoneCam=close|fps|chase` tries one.
 */
export const PHONE_CAM_DEFAULT: CamView = 'chase';
/** What `camViewRequested` falls back to on this screen. */
export function camDefault(search: string, phone: boolean): CamView {
  const q = urlParams(search).get('phoneCam');
  return phone ? (CAM_VIEWS.find(v => v === q) ?? PHONE_CAM_DEFAULT) : 'chase';
}
/** The view this page opens in: the address, the rider's last choice, else the screen's default. */
export function camViewAtStart(w: ScreenOf & { location?: { search: string }; localStorage?: Pick<Storage, 'getItem'> } = globalThis as never): CamView {
  const search = w.location?.search ?? '';
  let stored: string | null = null;
  try { stored = w.localStorage?.getItem('canalRecallCam') ?? null; } catch { /* storage may be blocked */ }
  return camViewRequested(search, stored, camDefault(search, isPhoneScreen(w)));
}

/** A finite number in [lo, hi] from a query value, else null. */
function boundedParam(v: string | null, lo: number, hi: number): number | null {
  if (v == null || v.trim() === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= lo && n <= hi ? n : null;
}

/** The eye and lens: `?fpsEye=<m>` (1-3) and `?fpsFov=<deg>` (30-100) override the defaults. */
export function fpsLensFromQuery(search: string): { eyeHeightM: number; fovDeg: number } {
  const q = new URLSearchParams(search);
  return { eyeHeightM: boundedParam(q.get('fpsEye'), 1, 3) ?? FPS_EYE_HEIGHT_M, fovDeg: boundedParam(q.get('fpsFov'), 30, 100) ?? FPS_FOV_DEG };
}

/**
 * The fov after a zoom inside the first-person view: `zoomRatio` is the game zoom's new/old factor (above 1: zoom in,
 * a narrower lens; below 1: zoom out, a wider one), clamped to FPS_ZOOM_FOV_MIN_DEG..FPS_ZOOM_FOV_MAX_DEG.
 */
export function fpsZoomFov(fovDeg: number, zoomRatio: number): number {
  if (!(zoomRatio > 0) || !Number.isFinite(zoomRatio)) return fovDeg;
  const next = fovDeg - Math.log(zoomRatio) * FPS_ZOOM_FOV_PER_LOG;
  return Math.min(FPS_ZOOM_FOV_MAX_DEG, Math.max(FPS_ZOOM_FOV_MIN_DEG, next));
}

/**
 * Look around in first person (lane fps-view-20261128, integrator ruling): a drag turns the head, bounded, and on
 * release the head eases back to the heading. Yaw is degrees right of the heading, pitch degrees below the default
 * look-down (positive looks further down; the map's pitch ceiling stops looking up past the horizon much).
 */
export interface FpsLook { yawDeg: number; downDeg: number }
export const FPS_LOOK_MAX_YAW_DEG = 100;
export const FPS_LOOK_MAX_DOWN_DEG = 35;
export const FPS_LOOK_MAX_UP_DEG = 0;
/** Degrees of head turn per CSS px dragged (a 360 px drag turns 90 deg). */
export const FPS_LOOK_DEG_PER_PX = 0.25;
/** Ease-back time constant on release, seconds. */
export const FPS_LOOK_RETURN_TAU_S = 0.3;

/** The look after a drag of (dx, dy) CSS px: dragging right turns the head left (grab-the-world), down looks up. */
export function dragFpsLook(look: FpsLook, dxPx: number, dyPx: number): FpsLook {
  const yaw = look.yawDeg - dxPx * FPS_LOOK_DEG_PER_PX;
  const down = look.downDeg - dyPx * FPS_LOOK_DEG_PER_PX;
  return {
    yawDeg: Math.max(-FPS_LOOK_MAX_YAW_DEG, Math.min(FPS_LOOK_MAX_YAW_DEG, yaw)),
    downDeg: Math.max(-FPS_LOOK_MAX_UP_DEG, Math.min(FPS_LOOK_MAX_DOWN_DEG, down)),
  };
}

/** One frame of the head easing back to the heading (released), frame-rate independent; exactly 0 once close. */
export function releaseFpsLook(look: FpsLook, dtS: number, tau = FPS_LOOK_RETURN_TAU_S): FpsLook {
  if (!(dtS > 0)) return look;
  const k = Math.exp(-Math.min(dtS, 0.25) / tau);
  const snap = (v: number) => (Math.abs(v * k) < 0.5 ? 0 : v * k);
  return { yawDeg: snap(look.yawDeg), downDeg: snap(look.downDeg) };
}

/** One frame of the head turning to something beside the road, `turnDeg` off the heading: the short way round, within what a drag allows. */
export function turnFpsLook(look: FpsLook, turnDeg: number, dtS: number, tau = FPS_LOOK_RETURN_TAU_S): FpsLook {
  if (!(dtS > 0)) return look;
  const short = ((turnDeg + 180) % 360 + 360) % 360 - 180;
  const to = Math.max(-FPS_LOOK_MAX_YAW_DEG, Math.min(FPS_LOOK_MAX_YAW_DEG, short));
  const k = Math.exp(-Math.min(dtS, 0.25) / tau);
  return { yawDeg: to + (look.yawDeg - to) * k, downDeg: look.downDeg * k };
}

/**
 * Labels at eye level (lane fps-view-20261128, the user on Valkenburgerstraat: "the street names in the distance are
 * super distracting"). Street and water names only within `lineDepthM` of the eye (the cross street you are about to
 * reach, not the one at the far end), map POIs only within `poiDepthM` and at most `poiMax` of them, nearest first.
 * Game points (the answered street, ferry landings) are exempt. `?fpsLabels=0` off (the chase rules: 4x the eye
 * distance, ~73 m, no count cap).
 */
export interface FpsLabelCaps { lineDepthM: number; poiDepthM: number; poiMax: number }
export const FPS_LABEL_CAPS: FpsLabelCaps = { lineDepthM: 45, poiDepthM: 60, poiMax: 3 };
/** `?fpsLabels=0`: none (the chase rules); `?fpsLineM=`, `?fpsPoiM=`, `?fpsPoiMax=` set one cap. */
export function fpsLabelCapsFromQuery(search: string): FpsLabelCaps | null {
  const q = new URLSearchParams(search);
  if (q.get('fpsLabels') === '0') return null;
  return {
    lineDepthM: boundedParam(q.get('fpsLineM'), 1, 1000) ?? FPS_LABEL_CAPS.lineDepthM,
    poiDepthM: boundedParam(q.get('fpsPoiM'), 1, 1000) ?? FPS_LABEL_CAPS.poiDepthM,
    poiMax: Math.round(boundedParam(q.get('fpsPoiMax'), 0, 100) ?? FPS_LABEL_CAPS.poiMax),
  };
}

export { DEFAULT_FOV_DEG };

/**
 * Top speed in first person (David 2026-12-11, "slow down the max speed in FPS mode"): at eye height the street
 * rushes past far faster than the same speed looks from the chase camera, so the bike's top speed is scaled by
 * FPS_SPEED_SCALE while the first-person view is drawn. `?fpsSpeed=<0.2-1>` overrides it (1: today's speed).
 */
export const FPS_SPEED_SCALE = 0.55;
export function fpsSpeedScaleFromQuery(search: string): number {
  const v = new URLSearchParams(search).get('fpsSpeed');
  if (v == null || v.trim() === '') return FPS_SPEED_SCALE;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0.2 && n <= 1 ? n : FPS_SPEED_SCALE;
}
/** Seconds for a speed above the cap to ease down to it (entering first person at full speed is not a brake slam). */
export const FPS_SPEED_EASE_S = 0.5;
/** One frame of easing `speed` (signed) toward the cap; unchanged when within it. */
export function easeSpeedToCap(speed: number, cap: number, dtS: number, tau = FPS_SPEED_EASE_S): number {
  if (!(cap >= 0) || Math.abs(speed) <= cap || !(dtS > 0)) return speed;
  const k = Math.exp(-Math.min(dtS, 0.25) / tau), sign = Math.sign(speed);
  return sign * (cap + (Math.abs(speed) - cap) * k);
}
