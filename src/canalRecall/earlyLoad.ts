// Work that brings the first street and the houses sooner, but shares the processor with the street graph: the camera
// heads for the start before its streets are read (engine/startCentre.ts), and a worker paints the facade pictures
// (look/atlasPaint.ts). On a 4-core machine that made a desktop ride start 2 to 7 s later while a phone's start did not
// move (load lab, 2026-12-22), so it is on for touch devices only until a real desktop has been timed.
// `?earlyLoad=1` / `?earlyLoad=0` sets it on any device.

export function earlyLoadOn(search: string, touch: boolean): boolean {
  const asked = /[?&]earlyLoad=([01])(?:&|$)/.exec(search)?.[1];
  return asked ? asked === '1' : touch;
}

export function pageLoadsEarly(): boolean {
  let touch = false;
  try { touch = !!globalThis.matchMedia?.('(pointer: coarse)')?.matches; } catch { /* no matchMedia */ }
  return earlyLoadOn(globalThis.location?.search ?? '', touch);
}
