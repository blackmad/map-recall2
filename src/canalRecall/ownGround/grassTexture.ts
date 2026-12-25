/**
 * Mown grass for the ground (gameGround.ts makeMaterials): blades lying over each other, one picture for every kind of
 * grass, which gives it its colour. The grass used to be random squares of 4 to 7 cm (`noise`), which up close read as a
 * blurred pattern of blocks.
 *
 * The picture averages to `GRASS_MEAN` in linear light, so a material whose colour is its tone over that average shows
 * the tone from afar, where the picture has shrunk to nothing. It repeats without a seam.
 *
 * Pure: no THREE, no DOM. Tested in grassTexture.test.ts.
 */
export const GRASS_M = 4;
export const GRASS_MEAN = 0.5;
/** Blades a square metre, their length and width in metres. */
const BLADES = 3400, LONG = [0.035, 0.085] as const, WIDE = 0.0075;

/** Linear light to the byte of a picture, by 1/2048. */
const SRGB = Uint8Array.from({ length: 2049 }, (_, i) => { const v = i / 2048; return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); });
const toSrgb = (v: number): number => SRGB[v < 1 ? (v * 2048) | 0 : 2048];

/** RGBA pixels of a square of grass, `px` wide: a power of two. It is painted while the ride loads, so no `Math` call in the inner loops. */
export function grassPixels(px: number): Uint8Array {
  let seed = 20261225;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
  // Between the blades: shade and thatch.
  const light = new Float32Array(px * px).fill(0.2), warm = new Float32Array(px * px), per = px / GRASS_M, last = px - 1;
  // Which way the grass leans and how fresh it is, by patches of a few decimetres that repeat with the picture.
  const n = 12, lattice = Array.from({ length: 3 }, () => Float32Array.from({ length: n * n }, rnd));
  const patch = (k: number, x: number, y: number) => {
    const u = (x / px) * n, v = (y / px) * n, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), at = (p: number, q: number) => lattice[k][(q % n) * n + (p % n)];
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
  const wide = Math.max(1, WIDE * per);
  for (let k = 0, count = Math.round(BLADES * GRASS_M * GRASS_M); k < count; k++) {
    const x = rnd() * px, y = rnd() * px, long = (LONG[0] + (LONG[1] - LONG[0]) * rnd()) * per, turn = patch(0, x, y) * 9 + (rnd() - 0.5) * 3.4, bend = (rnd() - 0.5) * 1.4;
    // Later blades lie on top and catch more light.
    const top = 0.42 + 0.5 * (k / count), tone = top * (0.62 + 0.5 * rnd()) * (0.86 + 0.28 * patch(1, x, y)), dry = rnd() < 0.07 ? 0.9 : (patch(2, x, y) - 0.5) * 0.5 + (rnd() - 0.5) * 0.35;
    let cx = x + px, cy = y + px, dx = Math.cos(turn), dy = Math.sin(turn);
    const steps = Math.ceil(long), curl = bend / steps;
    for (let s = 0; s < steps; s++) {
      const t = s / steps, half = (wide * (1 - 0.75 * t * t)) / 2, v = tone * (0.55 + 0.75 * t);
      cx += dx; cy += dy;
      for (let o = -half; o < half + 0.01; o += 0.7) {
        const at = ((cy + dx * o) & last) * px + ((cx - dy * o) & last);
        light[at] = v; warm[at] = dry;
      }
      const turned = dx - dy * curl; dy += dx * curl; dx = turned;
    }
  }
  let sum = 0;
  for (const v of light) sum += v;
  const k = (GRASS_MEAN * light.length) / sum, out = new Uint8Array(4 * px * px);
  for (let i = 0; i < light.length; i++) {
    const v = light[i] * k, w = warm[i];
    out[4 * i] = toSrgb(v * (1 + 0.38 * w)); out[4 * i + 1] = toSrgb(v * (1 + 0.04 * w)); out[4 * i + 2] = toSrgb(v * (1 - 0.3 * w)); out[4 * i + 3] = 255;
  }
  return out;
}
