// The "View" row's choices: the two flat maps and the three rider cameras (engine/fpsCamera.ts CamView) in one list.
// A camera used to hide behind the V key, which a phone does not have (David 2026-12-26). The saved preference stays
// `viewMode` ('chase' for every 3D view); which camera is remembered by the engine itself (`canalRecallCam`).

import { camViewAtStart, CAM_VIEWS, isPhoneScreen, type CamView } from '../engine/fpsCamera.ts';

export const RIDE_VIEWS = ['north', 'heading', 'chase', 'close', 'fps'] as const;
export type RideView = typeof RIDE_VIEWS[number];

/** The choices this screen offers: a phone's flat map is always north up (preferences.ts viewModeOnScreen). */
export function rideViewsOn(phone = isPhoneScreen()): readonly RideView[] {
  return phone ? RIDE_VIEWS.filter(view => view !== 'heading') : RIDE_VIEWS;
}

interface CamHost {
  canalRecallGame?: { vectorMap?: { camViewNow?(): CamView; setCamView?(view: CamView): void } };
  localStorage?: Pick<Storage, 'getItem' | 'setItem'>;
}

const isCam = (view: string): view is CamView => (CAM_VIEWS as readonly string[]).includes(view);

/** The choice that is on: the flat map, or the camera a 3D ride draws with. */
export function rideViewNow(viewMode: string, host: CamHost = globalThis as never): RideView {
  if (viewMode === 'north' || viewMode === 'heading') return viewMode;
  return host.canalRecallGame?.vectorMap?.camViewNow?.() ?? camViewAtStart(host as never);
}

/** The saved view mode for a choice; a camera is set on the way, or left for the engine to read when it starts. */
export function chooseRideView(view: RideView, host: CamHost = globalThis as never): 'north' | 'heading' | 'chase' {
  if (!isCam(view)) return view;
  const map = host.canalRecallGame?.vectorMap;
  if (map?.setCamView) map.setCamView(view);
  else try { host.localStorage?.setItem('canalRecallCam', view); } catch { /* storage may be blocked */ }
  return 'chase';
}

/** Whether the tilt and spin sliders move this view: not a flat map, nor a camera on the street, nor a phone's views, which frame the street themselves. */
export function viewTilts(view: RideView, phone = isPhoneScreen()): boolean {
  return !phone && (view === 'chase' || view === 'close');
}
