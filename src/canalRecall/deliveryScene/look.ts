// What stands round the bike, as distances read back from two small pictures taken from the rider's eye: left and right
// of the way ahead. The house walls live only on the graphics card once drawn, so this is how the game learns where a
// front really is, whether it is flat, and whether a lamp post stands in the way.

export const LOOK = { width: 320, height: 224, /** Half the picture's height over its distance; its half width is 1. */ tall: 0.7, eyeM: 1.6, nearM: 0.3, farM: 40 } as const;
export interface Vec2 { x: number; y: number }
/** One picture: metres straight ahead per pixel, rows from the bottom, 0 where nothing is drawn. `ahead` is a unit vector. */
export interface LookPicture { ahead: Vec2; depth: Float32Array }

/** Unpacks lookMaterial's pixels. */
export function unpackDepth(rgba: Uint8Array): Float32Array {
  const out = new Float32Array(rgba.length / 4);
  for (let i = 0; i < out.length; i++) if (rgba[i * 4 + 3]) out[i] = (rgba[i * 4] / 255 + rgba[i * 4 + 1] / 255 / 256) * LOOK.farM;
  return out;
}

/** Where the drawn front is felt for, metres along the wall and up from the ground: the door's own outline and what is inside it. */
const ALONG = [-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72], UP = [0.3, 0.7, 1.1, 1.5, 1.9, 2.3, 2.7];
export const FRONT_POINTS = ALONG.length * UP.length;

/** Offsets are metres from the eye with x east and y south, the game's axes. */
export class Look {
  constructor(private readonly pictures: readonly LookPicture[]) {}
  /** Share of the view that shows anything. */
  get filled(): number {
    let full = 0, all = 0;
    for (const { depth } of this.pictures) { all += depth.length; for (const d of depth) if (d) full++; }
    return full / Math.max(1, all);
  }
  /** Metres to what is drawn in the direction of a point, as a share of the way to that point; 0 for nothing, null out of view. */
  private reach(at: Vec2, up: number): number | null {
    for (const { ahead, depth } of this.pictures) {
      const d = at.x * ahead.x + at.y * ahead.y, right = -at.x * ahead.y + at.y * ahead.x;
      if (d <= LOOK.nearM || Math.abs(right) > d || Math.abs(up - LOOK.eyeM) > d * LOOK.tall) continue;
      const column = Math.min(LOOK.width - 1, Math.floor((right / d + 1) / 2 * LOOK.width)), row = Math.min(LOOK.height - 1, Math.floor(((up - LOOK.eyeM) / d / LOOK.tall + 1) / 2 * LOOK.height));
      return depth[row * LOOK.width + column] / d;
    }
    return null;
  }

  /** How far the front stands out from a wall at `at` facing `out`, looking at each of FRONT_POINTS; null where the look meets no wall there (a window, a gap, a post before it). */
  front(at: Vec2, out: Vec2): (number | null)[] {
    return ALONG.flatMap(along => UP.map(up => {
      const p = { x: at.x - out.y * along, y: at.y + out.x * along }, k = this.reach(p, up);
      if (!k) return null;
      const off = (p.x * k - at.x) * out.x + (p.y * k - at.y) * out.y;
      return Math.abs(off) > 1.2 ? null : off;
    }));
  }

  /** Whether nothing stands before a point `up` metres above the ground at `at`. */
  seen(at: Vec2, up: number): boolean {
    const k = this.reach(at, up);
    // Within a hand's breadth of them it is the wall they lean out of.
    return k !== null && (k === 0 || (1 - k) * Math.hypot(at.x, at.y) < 0.35);
  }
}
