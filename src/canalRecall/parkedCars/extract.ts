/**
 * Parked cars in the city's real parking bays (lane street-realism, 2026-12-22). Pure: no IO, no three.js.
 *
 * Bays: Gemeente Amsterdam "Parkeervakken", one polygon a bay. Whether a bay holds a car, and its paint, are read from
 * the PDOK orthophoto (scripts/street-life/build-parked-cars.ts), so a bay that stood empty on the photo is empty here.
 * The body type is not known: it follows a fixed mix, seeded by the bay's id.
 */
import { fromLocal, toLocal } from '../terraces/extract.js';
import { CAR_MODEL_IDS, CAR_SHAPES, type CarModelId } from './carModels.js';

export const PARKED_CARS_EXTRACT = 'parked-cars-v1';
/** Off: David, 2026-12-22, "don't put cars in the city yet". `?parkedCars=1` shows them. */
export const PARKED_CARS_DEFAULT = false;
/** Tile edge, metres in the game's local frame. */
export const CAR_TILE_M = 500;

/** Car paints, sRGB, as photographed in sun. */
export const CAR_PAINTS = {
  black: '#25282b', graphite: '#4b5156', grey: '#7f868a', silver: '#b4b9ba', white: '#eceeea', navy: '#27364f', blue: '#3f6f9f',
  red: '#a62f2a', green: '#4f6d55', beige: '#b5a68a', yellow: '#e0ad2f', orange: '#c9622b',
} as const;
export type CarPaint = keyof typeof CAR_PAINTS;
export const CAR_PAINT_IDS = Object.keys(CAR_PAINTS) as CarPaint[];

/** A tile: each car as model, x and y (decimetres from the tile's corner), heading (degrees ccw from east), paint. */
export interface CarTile { version: 1; cars: number[][] }
export interface CarIndex { version: 1; tiles: string[]; cars: number; attribution: string; photo: string }
export interface ParkedCar { model: CarModelId; paint: CarPaint; lng: number; lat: number; yaw: number }

export const tileKeyAt = (x: number, y: number): string => `${Math.floor(x / CAR_TILE_M)}_${Math.floor(y / CAR_TILE_M)}`;
export const tileOrigin = (key: string): [number, number] => key.split('_').map(v => Number(v) * CAR_TILE_M) as [number, number];

export function decodeTile(key: string, tile: CarTile): ParkedCar[] {
  const [ox, oy] = tileOrigin(key);
  return tile.cars.map(([m, x, y, deg, p]) => {
    const [lng, lat] = fromLocal(ox + x / 10, oy + y / 10);
    return { model: CAR_MODEL_IDS[m], paint: CAR_PAINT_IDS[p], lng, lat, yaw: deg * Math.PI / 180 };
  });
}
export function encodeTiles(cars: readonly ParkedCar[]): Map<string, CarTile> {
  const out = new Map<string, CarTile>();
  for (const c of cars) {
    const [x, y] = toLocal(c.lng, c.lat), key = tileKeyAt(x, y), [ox, oy] = tileOrigin(key);
    const deg = ((Math.round(c.yaw * 180 / Math.PI) % 360) + 360) % 360;
    (out.get(key) ?? out.set(key, { version: 1, cars: [] }).get(key)!).cars.push([CAR_MODEL_IDS.indexOf(c.model), Math.round((x - ox) * 10), Math.round((y - oy) * 10), deg, CAR_PAINT_IDS.indexOf(c.paint)]);
  }
  for (const t of out.values()) t.cars.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
  return out;
}

/** A steady 0..1 from a string. */
export function seeded(id: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
/** The body mix of an Amsterdam street (a guess: small cars lead). A bay too short for a body never gets it. */
const MIX: readonly (readonly [CarModelId, number])[] = [['city', 0.22], ['hatch', 0.35], ['suv', 0.21], ['estate', 0.15], ['van', 0.07]];
export function bodyFor(id: string, bayLengthM: number): CarModelId {
  const fits = MIX.filter(([m]) => CAR_SHAPES[m].length <= bayLengthM + 0.15), list = fits.length ? fits : [MIX[0]];
  let r = seeded(id, 1) * list.reduce((s, [, w]) => s + w, 0);
  for (const [m, w] of list) if ((r -= w) <= 0) return m;
  return list[list.length - 1][0];
}

type RGB = readonly [number, number, number];
const luma = (c: RGB) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/**
 * What the photo shows in a bay: `mid` its median colour, `bright` its brighter part (a car's roof and bonnet, not its
 * glass), `sd` the spread of its brightness, `road` and `far` the street on either side of it.
 */
export interface BayLook { mid: RGB; bright: RGB; sd: number; road: RGB; far: RGB }
/** `paint` null on a car: too dark to tell. `seen`: the photo shows whether a car stands there. In deep shade a dark car and bare paving look the same, and the bay is a guess. */
export interface BayRead { car: boolean; paint: CarPaint | null; seen: boolean }

const SHADE = 100;

/**
 * Paving is warm (red over blue) and even; a car's paint, glass and shadow are neither. In half shade everything turns
 * blue, so the warmth asked for follows the brightness. All 50 bays of Van Houweningenstraat, labelled by eye, read
 * right (parkedCars.test.ts).
 */
export function readBay(b: BayLook): BayRead {
  const l = luma(b.mid), warm = b.mid[0] - b.mid[2], hot = [b.bright, b.mid].some(c => c[0] - c[2] > 44 && (c[0] - c[1] > 36 || c[2] < c[0] * 0.55));
  const shade = l < SHADE && warm < -10 && (luma(b.road) < SHADE || luma(b.far) < SHADE);
  if (shade && !hot) {
    const top = luma(b.bright);
    // Bright paint shows even in shadow.
    if (top > 92) return { car: true, paint: top > 122 ? 'white' : 'silver', seen: true };
    // A dark car's outline shows, its colour does not.
    if (b.sd >= 13) return { car: true, paint: top > 80 ? 'grey' : null, seen: true };
    return { car: true, paint: null, seen: false };
  }
  if (!hot && b.sd < 28 && warm > (l >= 110 ? 5 : Math.max(-16, 5 - (110 - l) * 0.55))) return { car: false, paint: null, seen: true };
  return { car: true, paint: paintFor(b.bright), seen: true };
}

/** The paint nearest a car's photographed colour, in sun. */
export function paintFor(c: RGB): CarPaint {
  const l = luma(c), hi = Math.max(...c), lo = Math.min(...c), sat = (hi - lo) / Math.max(1, hi);
  if (hi === c[0] && sat > 0.24) return c[1] > c[2] * 1.35 ? (c[1] > c[0] * 0.68 ? 'yellow' : 'orange') : sat > 0.27 ? 'red' : 'beige';
  if (hi === c[1] && sat > 0.2) return 'green';
  // Every dark roof mirrors some sky: only a strong blue is paint.
  if (hi === c[2] && sat > (l < 95 ? 0.36 : 0.23)) return l < 95 ? 'navy' : 'blue';
  return l < 84 ? 'black' : l < 112 ? 'graphite' : l < 140 ? 'grey' : l < 178 ? 'silver' : 'white';
}

/** A bay the photo could not settle: how often such a bay holds a car, and the dark paints that would have hidden there. */
export const GUESS_FULL = 0.72;
const HIDDEN: readonly (readonly [CarPaint, number])[] = [['black', 0.4], ['graphite', 0.3], ['navy', 0.14], ['grey', 0.12], ['green', 0.04]];
export function guessPaint(id: string): CarPaint {
  let r = seeded(id, 7);
  for (const [p, w] of HIDDEN) if ((r -= w) <= 0) return p;
  return 'black';
}
