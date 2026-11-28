// The pinned poses of the frame-count gate (perf end-game lane 1, 2026-11-28; plan §3), from scripts/world/abSpots.ts
// plus the belt ride's 24 / 36 / 48 s poses (scripts/perf/layer-tris.mjs: Waag -> Westerkerk on rails at 9 m/s, so
// 216 / 324 / 432 m of rails). Every pose is a held camera, so a pose is the same frame on every load:
//   chase   camera centre + zoom + bearing at the chase pitch (vm.pitchForViewMode('chase'));
//   pitched camera centre + zoom + bearing + pitch;
//   eye     an eye (lng, lat, metres over the ground) looking `bearing` at `pitch` (s3-slab-user's fitted pose).
// `rider` is where the ride spawns (`#race=`): the detail rings follow the rider, so it is part of the pose. The aerial
// poses keep the rider at the Free Ride start, as in the user's shots (abSpots.ts AERIAL_USER_SPOTS).
import { AB_SPOTS, AERIAL_USER_SPOTS, SWAP_SPOTS } from '../world/abSpots';

export type LngLat = readonly [number, number];
export type FramePose =
  | { name: string; kind: 'chase'; rider: LngLat; face: LngLat; center: LngLat; zoom: number; bearing: number }
  | { name: string; kind: 'pitched'; rider: LngLat; face: LngLat; center: LngLat; zoom: number; bearing: number; pitch: number }
  | { name: string; kind: 'eye'; rider: LngLat; face: LngLat; eye: readonly [number, number, number]; bearing: number; pitch: number };

/** Degrees clockwise from north, from `at` to `face` (world-v1-ab.spec.ts bearingOf). */
export const bearingOf = (at: LngLat, face: LngLat) => Math.atan2((face[0] - at[0]) * Math.cos(at[1] * Math.PI / 180), face[1] - at[1]) * 180 / Math.PI;

const swap = (n: string) => SWAP_SPOTS.find(s => s.name === n)!;
const ab = (n: string) => AB_SPOTS.find(s => s.name === n)!;
const aerial = (n: string) => AERIAL_USER_SPOTS.find(s => s.name === n)! as { name: string; centre: readonly [number, number]; zoom: number; pitch: number; bearing: number };
/** Free Ride start (the rider in every aerial-*-user shot): the Marineterrein, Nieuwe Vaart. */
const FREE_RIDE_START: LngLat = [4.9105, 52.3722];
/** world-v1-ab.spec.ts FIXED_ZOOM: the AB spots' held zoom. */
const AB_ZOOM = 17.5;

/**
 * The belt ride's chase camera at 216 / 324 / 432 m of rails from the Waag towards the Westerkerk, read from the game
 * (rider parked on the rail point, chase camera settled 6 s; artifacts/perf-gates/belt-calib.mjs, 2026-11-28, main
 * eb7e2b0570, 1440 x 900): the camera centre, zoom and bearing the ride's pose had, held from then on.
 */
const BELT: Record<string, { rider: LngLat; center: LngLat; zoom: number; bearing: number; pitch: number }> = {
  'belt-24s': { rider: [4.897715, 52.372141], center: [4.897535, 52.371981], zoom: 17.98, bearing: -145.6, pitch: 60 },
  'belt-36s': { rider: [4.896758, 52.371542], center: [4.896479, 52.371636], zoom: 17.98, bearing: -61.1, pitch: 60 },
  'belt-48s': { rider: [4.895374, 52.372018], center: [4.895095, 52.372112], zoom: 17.98, bearing: -61.1, pitch: 60 },
};

function swapPose(n: 'westerkerk' | 'nassaukade' | 's1-hoftuin' | 's3-slab-user'): FramePose {
  const s: any = swap(n);
  if (s.eye) return { name: n, kind: 'eye', rider: s.rider, face: s.face, eye: s.eye, bearing: s.bearing, pitch: s.pitch };
  if (s.pitch == null) return { name: n, kind: 'chase', rider: s.rider, face: s.face, center: s.camera, zoom: s.zoom, bearing: s.bearing };
  return { name: n, kind: 'pitched', rider: s.rider, face: s.face, center: s.camera, zoom: s.zoom, bearing: s.bearing, pitch: s.pitch };
}
function abPose(n: 'bloemgracht-80' | 'ijburg-edge'): FramePose {
  const s = ab(n);
  return { name: n, kind: 'chase', rider: s.at, face: s.face, center: s.at, zoom: AB_ZOOM, bearing: bearingOf(s.at, s.face) };
}
function aerialPose(n: string): FramePose {
  const s = aerial(n);
  return { name: n, kind: 'pitched', rider: FREE_RIDE_START, face: s.centre, center: s.centre, zoom: s.zoom, bearing: s.bearing, pitch: s.pitch };
}
function beltPose(n: string): FramePose {
  const b = BELT[n];
  return { name: n, kind: 'pitched', rider: b.rider, face: b.center, center: b.center, zoom: b.zoom, bearing: b.bearing, pitch: b.pitch };
}

export const FRAME_POSES: readonly FramePose[] = [
  swapPose('westerkerk'), swapPose('nassaukade'), abPose('bloemgracht-80'), swapPose('s1-hoftuin'), swapPose('s3-slab-user'), abPose('ijburg-edge'),
  beltPose('belt-24s'), beltPose('belt-36s'), beltPose('belt-48s'),
  aerialPose('aerial-marineterrein-user'), aerialPose('aerial-singelgracht-user'), aerialPose('aerial-science-park-user'), aerialPose('aerial-nieuwmarkt-user'),
];
