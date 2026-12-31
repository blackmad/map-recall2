// The phone's view from above: a tilted camera over the street, like Diablo's, that shows fronts as well as roofs
// (David 2026-12-27: "3/4 Diablo view to show off the buildings", "maybe turn with you some"). Looking across the
// street shows a row of fronts, but in a narrow street the near row then hides the rider and the way ahead. So the view
// looks aside as far as there is room: well aside over a canal or a square, nearly along a narrow street.

import { urlParams } from '../urlParams';

export interface AboveView {
  /** Tilt when it looks well aside, and when it looks along a narrow street (lower, or only roofs would show). */
  pitchDeg: number;
  alongPitchDeg: number;
  /** Metres of street across the screen at the rider. */
  acrossM: number;
  /** How far aside of the way ahead the view may look, degrees, most first. */
  asides: readonly number[];
  /** Fastest turn, degrees a second, and how gently it settles, seconds. */
  turnDegS: number;
  settleS: number;
}
export const ABOVE_VIEW: AboveView = { pitchDeg: 52, alongPitchDeg: 64, acrossM: 46, asides: [45, 36, 28, 20, 12, 5], turnDegS: 40, settleS: 0.9 };
/** The way ahead that has to stay in sight, metres before the rider. */
export const ABOVE_SEEN_M = [0, 10, 22] as const;

/** The bike drawn a little larger than elsewhere, to be found at a glance; the boat near its own size, or it fills the canal. */
export const ABOVE_BIKE_SCALE = 1.4;
export const ABOVE_BOAT_SCALE = 1.25;

/** `?above=0` keeps a phone's old high chase, to compare. */
export function aboveFromQuery(search: string): boolean { return urlParams(search).get('above') !== '0'; }

const wrap = (deg: number): number => ((deg + 180) % 360 + 360) % 360 - 180;

/** How far a look is off the way ahead, degrees, right positive. */
export const offWay = (bearingDeg: number, headingDeg: number): number => wrap(bearingDeg - headingDeg);

export interface AboveTurn { bearingDeg: number; /** The side it looks to, degrees off the way ahead (right is positive). */ asideDeg: number }

/** Whether the rider and the way ahead are in sight when the view looks along `bearingDeg`. */
export type InSight = (bearingDeg: number) => boolean;

/** The tilt for a look `asideDeg` off the way ahead. */
export function abovePitch(asideDeg: number, view: AboveView = ABOVE_VIEW): number {
  const t = Math.min(1, Math.abs(asideDeg) / 36);
  return view.alongPitchDeg + (view.pitchDeg - view.alongPitchDeg) * t;
}

/** The look a ride starts with: the farthest clear one. */
export function aboveStart(headingDeg: number, inSight: InSight, view: AboveView = ABOVE_VIEW): AboveTurn {
  const asideDeg = aboveChoices(headingDeg, inSight, view).reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a));
  return { bearingDeg: wrap(headingDeg + asideDeg), asideDeg };
}

type LngLat = [number, number];
/** Eye-to-street distance the look is tried over: past the tallest ordinary houses at this tilt. */
const LOOK_M = 45;
/** The middle of the picture: a little beyond the rider, who then stands just under the middle, above the touch buttons. */
export function aboveCentre(at: Readonly<LngLat>, bearingDeg: number, leadM = 6): LngLat {
  const b = bearingDeg * Math.PI / 180;
  return [at[0] + Math.sin(b) * leadM / (111320 * Math.cos(at[1] * Math.PI / 180)), at[1] + Math.cos(b) * leadM / 111320];
}

/** Whether the rider at `at` and the street ahead are clear of houses for a look along `bearingDeg`. */
export function aboveInSight(at: Readonly<LngLat>, headingDeg: number, bearingDeg: number, blocked: (from: LngLat, to: LngLat, altitudeM: number) => boolean, view: AboveView = ABOVE_VIEW): boolean {
  const mLat = 111320, mLng = mLat * Math.cos(at[1] * Math.PI / 180), h = headingDeg * Math.PI / 180, b = bearingDeg * Math.PI / 180;
  const altitudeM = LOOK_M / Math.tan(abovePitch(offWay(bearingDeg, headingDeg), view) * Math.PI / 180);
  return ABOVE_SEEN_M.every(m => {
    const to: LngLat = [at[0] + Math.sin(h) * m / mLng, at[1] + Math.cos(h) * m / mLat];
    return !blocked([to[0] - Math.sin(b) * LOOK_M / mLng, to[1] - Math.cos(b) * LOOK_M / mLat], to, altitudeM);
  });
}

/** The farthest clear look aside on each side; a side with none is left out, and straight ahead is always there. */
export function aboveChoices(headingDeg: number, inSight: InSight, view: AboveView = ABOVE_VIEW): number[] {
  const best = (side: number) => view.asides.find(a => inSight(wrap(headingDeg + side * a)));
  return [1, -1].flatMap(side => { const a = best(side); return a === undefined ? [] : [side * a]; }).concat(0);
}

/**
 * Where to look: far aside is good, turning the picture is bad. The look it has stays while it is clear and not much
 * worse, so the picture does not hunt between two sides.
 */
export function chooseAside(turn: AboveTurn, headingDeg: number, inSight: InSight, view: AboveView = ABOVE_VIEW): number {
  const worth = (aside: number) => Math.abs(aside) - 0.2 * Math.abs(wrap(headingDeg + aside - turn.bearingDeg));
  const choices = aboveChoices(headingDeg, inSight, view);
  const top = choices.reduce((a, b) => (worth(b) > worth(a) ? b : a));
  return inSight(wrap(headingDeg + turn.asideDeg)) && worth(top) < worth(turn.asideDeg) + 10 ? turn.asideDeg : top;
}

/** One frame of the view's turn. */
export function stepAboveTurn(turn: AboveTurn, headingDeg: number, asideDeg: number, dtS: number, view: AboveView = ABOVE_VIEW): AboveTurn {
  const left = wrap(headingDeg + asideDeg - turn.bearingDeg);
  const step = Math.min(view.turnDegS * dtS, Math.abs(left) * (1 - Math.exp(-dtS / view.settleS)));
  return { bearingDeg: wrap(turn.bearingDeg + Math.sign(left) * step), asideDeg };
}

/** The map zoom that puts `acrossM` metres on a screen `widthPx` wide. */
export function aboveZoom(lat: number, widthPx: number, view: AboveView = ABOVE_VIEW): number {
  return Math.log2(40075016.686 * Math.cos(lat * Math.PI / 180) / 512 * widthPx / view.acrossM);
}

/** Zoom levels the rider has pinched in (+) or out (-) since the ride began at map zoom `began`; null while it has not. */
export function abovePinch(zoom: number, began: number | null): number {
  return began != null && began > 0 && zoom > 0 ? Math.max(-1.5, Math.min(1.2, Math.log2(zoom / began))) : 0;
}
