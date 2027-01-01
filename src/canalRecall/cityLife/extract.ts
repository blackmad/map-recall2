// The places of the borrowed clutter and birds (scripts/city-life/place.ts writes them, engine/cityLifeLayer.ts draws them).
import { fromLocal } from '../terraces/extract';

export const CITY_LIFE_EXTRACT = 'city-life-v1.json';
/** Clutter and birds are on for computers; phones wait for a try on a real one. `?cityLife=1` for both anywhere, `=clutter` or `=birds` for one; `=0` for nothing, the statues included. */
export const CITY_LIFE_DEFAULT = { desk: true, touch: false } as const;
/** What a thing stands on: the pavement, the water, a boat or the air (the height of both is over the water). */
export const LEVELS = ['ground', 'water', 'boat', 'air'] as const;
export type Level = (typeof LEVELS)[number];
export interface LifeItem { model: string; lng: number; lat: number; /** Radians, ccw from east. */ yaw: number; level: Level; /** Metres over the level. */ z: number; /** Leans back this far against a wall, radians. */ lean: number }
/** `items`: model, x and y in centimetres from the city's origin, yaw in degrees, level, height in centimetres, lean in degrees. */
export interface CityLifeExtract { version: 1; models: string[]; items: [number, number, number, number, number, number?, number?][] }

export function decodeLife(ex: CityLifeExtract): LifeItem[] {
  if (ex.version !== 1 || !Array.isArray(ex.items)) throw new Error('Invalid city life extract');
  return ex.items.map(([m, x, y, deg, level, z = 0, lean = 0]) => {
    const [lng, lat] = fromLocal(x / 100, y / 100);
    return { model: ex.models[m], lng, lat, yaw: deg * Math.PI / 180, level: LEVELS[level], z: z / 100, lean: lean * Math.PI / 180 };
  });
}

export type LifePart = 'clutter' | 'bird' | 'statue';
/** What the address asks for. */
export function lifeParts(search: string | null | undefined, dflt: boolean = CITY_LIFE_DEFAULT.desk): Set<LifePart> {
  const v = new URLSearchParams(search ?? '').get('cityLife');
  if (v === 'clutter') return new Set(['clutter', 'statue']);
  if (v === 'birds') return new Set(['bird', 'statue']);
  if (v === '0') return new Set();
  return new Set(v === '1' || (v === null && dflt) ? ['clutter', 'bird', 'statue'] : ['statue']);
}
