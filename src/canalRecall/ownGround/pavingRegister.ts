/**
 * What a carriageway or parking bay is paved with, from Amsterdam's own paving register.
 *
 * roads-v1 takes the material from the national survey (BGT `fysiek_voorkomen`), which only says "closed" or "open"
 * paving and is often out of date: the Van Houweningenstraat has been brick since 1992 and the survey still calls it
 * closed, so the game drew asphalt there. The city keeps a register of the paving it maintains (dataset
 * `objectenopenbareruimte`, table `verhardingen`) with the actual product: "Straatbaksteen", "Steenmastiekasfalt".
 *
 * The register is not always right either (it lists part of the A10 as brick), so where the two disagree the spring
 * aerial photo has the casting vote: fired brick is redder than it is green, asphalt is grey. See `settle`.
 */
import { inRings } from './parks.ts';
import type { RoadClass, RoadMesh } from './roadCells.ts';

export type RegisterMesh = Extract<RoadMesh, 'asphalt' | 'klinker' | 'cycle' | 'gravel'>;

/** One register polygon in local metres. `h` is the survey's relative level, so a street is not given its viaduct's paving. */
export interface RegisterArea { mesh: RegisterMesh; h: number; street?: string; rings: [number, number][][] }

/** The mesh a register row stands for, or null when it names no product or neither of the two. */
export function registerMesh(typeObject: string | null | undefined, typePlus: string | null | undefined): RegisterMesh | null {
  switch (typeObject) {
    case 'Asfaltverharding': return 'asphalt';
    // Poured concrete is a closed surface; the game draws every closed carriageway as asphalt.
    case 'Betonverharding': return 'asphalt';
    // Slabs of several metres are neither clinkers nor asphalt: leave what the survey says.
    case 'Elementenverharding': return typePlus === 'Betonelement' ? null : 'klinker';
    default: return null;
  }
}

/** What a footpath of the register is made of where that is not tiles: a park path of asphalt, or of gravel, shells or earth. */
export function registerPathMesh(typeObject: string | null | undefined): Extract<RegisterMesh, 'asphalt' | 'gravel'> | null {
  if (typeObject === 'Asfaltverharding') return 'asphalt';
  return typeObject === 'Halfverharding' || typeObject === 'Onverhard' ? 'gravel' : null;
}

/** A footpath draws in its own material only where this much of its edge lies in the green: along a street the pavement stays one grey (roadSurfaces.ts surfaceLayer). */
export const PATH_APART = 0.6;
const EDGE_STEP_M = 2, EDGE_OUT_M = 0.6;
/** The part of a polygon's edge with no other paving just outside it. `paved(x, y)`: is there any, other than a path like this one? */
export function edgeApart(rings: [number, number][][], paved: (x: number, y: number) => boolean): number {
  let n = 0, free = 0;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j], dx = ring[i][0] - ax, dy = ring[i][1] - ay, len = Math.hypot(dx, dy);
    for (let s = Math.min(len, EDGE_STEP_M) / 2; s < len; s += EDGE_STEP_M) {
      const x = ax + dx * s / len, y = ay + dy * s / len, nx = -dy / len * EDGE_OUT_M, ny = dx / len * EDGE_OUT_M;
      const out = inRings(rings, x + nx, y + ny) ? [x - nx, y - ny] : [x + nx, y + ny];
      if (inRings(rings, out[0], out[1])) continue;
      // A short side stands for its own length, so a ragged edge does not outvote a straight one.
      const w = Math.min(len, EDGE_STEP_M);
      n += w; if (!paved(out[0], out[1])) free += w;
    }
  }
  return n ? free / n : 0;
}

/** The register only settles roads for cars and their parking: every other class has its own surface rule (roadSurfaces.ts). */
export const REGISTER_CLASSES: readonly RoadClass[] = ['carriage', 'parking'];
/** Of the sampled points, how many must lie on one material before it replaces the survey's. */
export const REGISTER_SHARE = 0.6;
const STEP_M = 1.5, BUCKET_M = 50;

export class PavingRegister {
  private readonly buckets = new Map<string, { area: RegisterArea; box: [number, number, number, number] }[]>();

  constructor(areas: Iterable<RegisterArea>) {
    for (const area of areas) {
      const box = boxOf(area.rings[0]);
      for (let i = Math.floor(box[0] / BUCKET_M); i <= Math.floor(box[2] / BUCKET_M); i++) for (let j = Math.floor(box[1] / BUCKET_M); j <= Math.floor(box[3] / BUCKET_M); j++) {
        const k = `${i}_${j}`, list = this.buckets.get(k);
        if (list) list.push({ area, box }); else this.buckets.set(k, [{ area, box }]);
      }
    }
  }

  private areaAt(x: number, y: number, h: number): RegisterArea | null {
    for (const { area, box } of this.buckets.get(`${Math.floor(x / BUCKET_M)}_${Math.floor(y / BUCKET_M)}`) ?? []) {
      if (area.h === h && x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && inRings(area.rings, x, y)) return area;
    }
    return null;
  }

  /** The material most of this polygon lies on and the street it belongs to, or null when the register does not settle it. */
  under(rings: [number, number][][], h: number): { mesh: RegisterMesh; street?: string } | null {
    const [x0, y0, x1, y1] = boxOf(rings[0]);
    // A narrow bay can fall between the points of the normal grid, so the step halves until some land inside.
    for (let step = STEP_M; step > 0.15; step /= 2) {
      let n = 0;
      const count: Record<RegisterMesh, number> = { asphalt: 0, klinker: 0, cycle: 0, gravel: 0 }, streets = new Map<string, number>();
      for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) {
        if (!inRings(rings, x, y)) continue;
        n++;
        const area = this.areaAt(x, y, h);
        if (!area) continue;
        count[area.mesh]++;
        if (area.street) streets.set(area.street, (streets.get(area.street) ?? 0) + 1);
      }
      if (n < 5) continue;
      const mesh = (['cycle', 'klinker', 'gravel', 'asphalt'] as const).reduce((a, b) => (count[b] > count[a] ? b : a));
      if (count[mesh] / n < REGISTER_SHARE) return null;
      return { mesh, street: [...streets].sort((a, b) => b[1] - a[1])[0]?.[0] };
    }
    return null;
  }
}

/** Below this redness a carriageway in the photo is grey; above the second it is brick (median (red - green) / brightness). */
export const PHOTO_GREY = 0.01, PHOTO_BRICK = 0.03;

/**
 * The material to draw when the survey and the register disagree. `redness` is null where the photo cannot tell: in
 * shade, under trees, or under parked cars.
 *
 * To clinkers: the register is believed unless the photo is plainly grey. In a sample of 20 it was right in all but one
 * of the places the photo could settle. To asphalt: only when the photo agrees, because there the register was wrong
 * about one time in four. Grey concrete clinkers look like asphalt from above, so some of those stay asphalt.
 */
export function settle(survey: RegisterMesh, register: RegisterMesh, redness: number | null): RegisterMesh {
  if (survey === register) return survey;
  if (register === 'klinker') return redness !== null && redness < PHOTO_GREY ? 'asphalt' : 'klinker';
  return redness !== null && redness < PHOTO_BRICK ? 'asphalt' : 'klinker';
}

/** Below this redness in the close photo (10 cm a pixel) a cycle path is grey. The 50 cm photo is too coarse for a 2 m path. */
export const CYCLE_GREY_CLOSE = 0.02;
/** Above this redness a path the register calls grey is red after all. */
export const CYCLE_RED = 0.03;

/** What the register's colour says of a cycle path: `cycle` for red, `asphalt` for any grey, null when it names no colour. */
export function registerCycleMesh(kleur: string | null | undefined): RegisterMesh | null {
  if (!kleur) return null;
  return /^(rood|roze)/i.test(kleur) ? 'cycle' : /^(grijs|zwart|ral9005)/i.test(kleur) ? 'asphalt' : null;
}

/**
 * Red or grey for a cycle path. The survey has no colour, so every path used to be drawn red (David 2026-12-22, the
 * Slibveldenweg). Where the register says red it is red: in a sample of 12 where the photo read grey, the photo was
 * looking at a viaduct, a tree or a shadow. Where it says grey it is grey unless the photo is plainly red. Where it says
 * nothing (paths other owners maintain) only the close photo counts, and an unreadable one leaves the path red.
 */
export function cycleMesh(register: RegisterMesh | null, coarse: number | null, close: number | null): 'cycle' | 'asphalt' {
  if (register === 'cycle') return 'cycle';
  if (register === 'asphalt') return (close ?? coarse ?? 0) >= CYCLE_RED ? 'cycle' : 'asphalt';
  return close !== null && close < CYCLE_GREY_CLOSE ? 'asphalt' : 'cycle';
}

/** Redness of the sunlit pixels of a carriageway, or null when too few are sunlit. `at` holds each pixel's place in the packed `rgb`. */
export function photoRedness(rgb: ArrayLike<number>, at: readonly number[], sunlit = 0.12): number | null {
  const red: number[] = [];
  for (const i of at) {
    const r = rgb[i], g = rgb[i + 1], light = (r + g + rgb[i + 2]) / 3;
    // Shade is blue, and road paint, white cars and roof glass are blown out; neither says anything about the paving.
    if (light > 95 && light < 205) red.push((r - g) / light);
  }
  if (red.length < 40 || red.length < at.length * sunlit) return null;
  return red.sort((a, b) => a - b)[red.length >> 1];
}

function boxOf(ring: [number, number][]): [number, number, number, number] {
  const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of ring) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
  return b;
}
