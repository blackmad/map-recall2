// How a bird on the water drifts, a slow round of a metre, and how a gull circles over it: always looking where it goes.
export const SWIM_R = 1.1, SWIM_MPS = 0.16;
/** Birds of one 40 m square keep the same clock, so a family keeps together. */
export function swim(x: number, y: number, seconds: number): { x: number; y: number; yaw: number } {
  const a = seconds * SWIM_MPS / SWIM_R + (Math.floor(x / 40) * 1.7 + Math.floor(y / 40) * 2.9) % (2 * Math.PI);
  return { x: x + Math.cos(a) * SWIM_R, y: y + Math.sin(a) * SWIM_R, yaw: a + Math.PI / 2 };
}
export const SOAR_R = 11, SOAR_MPS = 6, /** Leaning into its turn, radians. */ SOAR_BANK = 0.32;
/** Each gull has its own clock; every other one goes the other way round. `bank` lowers the wing on the inside. */
export function soar(x: number, y: number, seconds: number): { x: number; y: number; yaw: number; bank: number } {
  const way = Math.abs(Math.floor(x)) % 2 ? 1 : -1, a = way * seconds * SOAR_MPS / SOAR_R + (x * 0.37 + y * 0.53) % (2 * Math.PI);
  return { x: x + Math.cos(a) * SOAR_R, y: y + Math.sin(a) * SOAR_R, yaw: a + way * Math.PI / 2, bank: -way * SOAR_BANK };
}
