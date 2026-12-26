/**
 * The time of day (David 2026-12-26: golden hour, "a low evening sun with shops and living rooms lit from inside", and
 * "a nightime mode might be nice too"). `?time=golden|night` (or `window.__canalRecallTime`), day when absent.
 *
 * Every wall, paving and water tone in the game is fitted against the Bright day light. That fit stays as it is: a time
 * only swaps the lights, the tone curve and the sky of the shared frame, and tells the glass and the rooms whether
 * somebody is home. Read once per page, so a page never holds two shader texts under one program key; by day every
 * shader is the text it was before.
 */
import type { LightRigOptions } from '../rendererShared/lightRig.js';
import type { LivelyLight } from '../rendererShared/livelyLight.js';

export type TimeOfDay = 'day' | 'golden' | 'night';
export const TIMES: readonly TimeOfDay[] = ['day', 'golden', 'night'];
type RGB = readonly [number, number, number];

export interface TimeLook {
  readonly rig: Required<Pick<LightRigOptions, 'sunAzimuthDeg' | 'sunElevationDeg' | 'sunColour' | 'sunIntensity' | 'skyColour' | 'groundColour' | 'skyIntensity' | 'skyLean' | 'shadowIntensity'>>;
  /** Laid over the Bright tone curve (livelyLight.ts). */
  readonly tone: Partial<LivelyLight>;
  /** sRGB: overhead, the haze at the horizon (also what far streets fade to), what glass mirrors low down, and under the horizon the street's own tone, so a hair crack in the paving does not show. */
  readonly sky: { readonly zenith: string; readonly haze: string; readonly horizon: string; readonly under: string };
  /** The glow round the sun or moon in the sky, sRGB, and how tight it is; `disc` draws the body itself (cosine of its radius). */
  readonly glow: { readonly colour: string; readonly power: number; readonly strength: number; readonly disc: number; readonly stars: number };
  /** Facades and street as glass mirrors them, sRGB. */
  readonly mirrored: { readonly facades: string; readonly street: string };
  /** Daylight left on what the page draws unlit (curtains seen from outside, dark rooms, the sky's tint on glass): 1 is day. */
  readonly ambient: number;
  /** Share of homes with somebody in, of upper windows lit in such a home, and of street rooms lit. */
  readonly home: { readonly houses: number; readonly upper: number; readonly street: number };
  /** Lamp light in a room, linear, on its walls and through its curtains. */
  readonly lamp: RGB;
  readonly curtain: RGB;
  /** What a lit living room and a lit shop are multiplied by. */
  readonly room: RGB;
  readonly shop: RGB;
  /** Tint of the modelled shop rooms (roomKit): their lamps are warmer than by day. */
  readonly kit: RGB;
  /** Linear light a lit shop throws on the pavement in front of it. */
  readonly spill: RGB;
  /** Street lamps: how strongly their heads glow (0: the lamps are still out), the light under them (0: no light sources at all), its colour. */
  readonly street: { readonly head: number; readonly light: number; readonly pool: number; readonly colour: string };
  readonly water: { readonly bank: RGB; readonly horizon: RGB; readonly zenith: RGB; readonly foot: RGB; readonly smear: number };
}

export const TIME_LOOKS: Readonly<Record<Exclude<TimeOfDay, 'day'>, TimeLook>> = {
  golden: {
    rig: { sunAzimuthDeg: 292, sunElevationDeg: 17, sunColour: '#ffb066', sunIntensity: 7.0, skyColour: '#dccfe2', groundColour: '#efbd8c', skyIntensity: 2.7, skyLean: 0.45, shadowIntensity: 0.9 },
    tone: { exposure: 1.42, saturation: 1.1 },
    sky: { zenith: '#a9c2ea', haze: '#ffe3bf', horizon: '#f6c79b', under: '#b8a7a5' },
    glow: { colour: '#ffb45e', power: 9, strength: 0.6, disc: 0.9994, stars: 0 },
    mirrored: { facades: '#7a6150', street: '#93806b' },
    ambient: 0.72,
    home: { houses: 0.7, upper: 0.4, street: 0.75 },
    lamp: [1.2, 0.72, 0.32], curtain: [1.2, 0.78, 0.4], room: [1.55, 1.2, 0.8], shop: [1.35, 1.14, 0.88], kit: [1.1, 0.98, 0.82], spill: [0.12, 0.075, 0.035],
    street: { head: 0, light: 0, pool: 0, colour: '#ffc987' },
    water: { bank: [0.1, 0.07, 0.04], horizon: [0.8, 0.5, 0.28], zenith: [0.26, 0.34, 0.5], foot: [0.03, 0.022, 0.014], smear: 0.95 },
  },
  night: {
    rig: { sunAzimuthDeg: 215, sunElevationDeg: 40, sunColour: '#b9c9ff', sunIntensity: 0.42, skyColour: '#8ea4e6', groundColour: '#8d86a6', skyIntensity: 0.95, skyLean: 0.2, shadowIntensity: 0.7 },
    tone: { exposure: 1.4, saturation: 1.1, contrast: 1.0 },
    sky: { zenith: '#101c44', haze: '#3b4a7c', horizon: '#33416f', under: '#a89ba1' },
    glow: { colour: '#8fa3e0', power: 24, strength: 0.4, disc: 0.99965, stars: 1 },
    mirrored: { facades: '#231f2b', street: '#2c2833' },
    ambient: 0.16,
    home: { houses: 0.78, upper: 0.55, street: 0.82 },
    lamp: [0.95, 0.56, 0.24], curtain: [0.72, 0.45, 0.21], room: [1.25, 0.95, 0.6], shop: [1.05, 0.88, 0.66], kit: [1.02, 0.86, 0.66], spill: [0.17, 0.105, 0.045],
    street: { head: 1, light: 7.5, pool: 0.07, colour: '#ffc27a' },
    water: { bank: [0.02, 0.02, 0.03], horizon: [0.045, 0.065, 0.14], zenith: [0.012, 0.02, 0.05], foot: [0.006, 0.006, 0.008], smear: 1.5 },
  },
};

export function timeOfDayFrom(search?: string): TimeOfDay {
  const g = globalThis as { __canalRecallTime?: string; location?: { search?: string } };
  const v = /[?&]time=([\w-]+)/.exec(search ?? g.location?.search ?? '')?.[1] ?? (search === undefined ? g.__canalRecallTime : undefined);
  return (TIMES as readonly string[]).includes(v ?? '') ? v as TimeOfDay : 'day';
}
export const timeLookOf = (t: TimeOfDay): TimeLook | null => (t === 'day' ? null : TIME_LOOKS[t]);

const touch = (): boolean => !!(globalThis as { matchMedia?: (query: string) => { matches: boolean } }).matchMedia?.('(pointer: coarse)').matches;
/** The page's time, null by day. Phones and tablets stay on day until their crash is understood: more lights, more to draw. */
export const TIME: TimeLook | null = touch() ? null : timeLookOf(timeOfDayFrom());
