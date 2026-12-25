/**
 * The photographed look of one hall: a wall colour and bands that run along every exposed wall, such as the strip of
 * windows under the eaves of the RAI's southern halls or the concrete edge of the deck before them. It replaces the
 * palette colour and the guessed doors of the shed kit (industrialKit.ts). Tiles carry nested properties as text, so
 * `readHallLook` takes either form and drops anything malformed.
 */
export interface HallBand {
  /** Metres above the foot of the wall; a negative number counts down from the top of the wall. */
  from: number;
  to: number;
  hex: string;
  /** Metres the band stands proud of the wall. */
  proud?: number;
  /** Uprights across the band: one every `every` metres, `width` wide. */
  posts?: { every: number; width: number; hex: string };
}
export interface HallLook { wall: string; bands: HallBand[]; /** The panorama it was read from. */ photo?: string }

const HEX = /^#[0-9a-f]{6}$/i;

export function readHallLook(raw: unknown): HallLook | null {
  let v = raw;
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch { return null; } }
  const l = v as HallLook | null;
  if (!l || typeof l !== 'object' || !HEX.test(l.wall) || !Array.isArray(l.bands)) return null;
  const ok = (b: HallBand) => Number.isFinite(b?.from) && Number.isFinite(b?.to) && HEX.test(b?.hex)
    && (!b.posts || (b.posts.every > 0.3 && b.posts.width > 0 && HEX.test(b.posts.hex)));
  return l.bands.every(ok) ? l : null;
}

/** A band on a wall from `base` to `top`, or null when the wall is too low for it. A `to` of 0 means the top. */
export function bandHeights(b: HallBand, base: number, top: number): [number, number] | null {
  const from = b.from < 0 ? top + b.from : base + b.from, to = b.to <= 0 ? top + b.to : base + b.to;
  const z0 = Math.max(base, from), z1 = Math.min(top, to);
  return z1 - z0 > 0.1 ? [z0, z1] : null;
}
