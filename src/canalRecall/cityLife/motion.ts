// How a bird on the water drifts: a slow round of a metre, always looking where it goes.
export const SWIM_R = 1.1, SWIM_MPS = 0.16;
/** Birds of one 40 m square keep the same clock, so a family keeps together. */
export function swim(x: number, y: number, seconds: number): { x: number; y: number; yaw: number } {
  const a = seconds * SWIM_MPS / SWIM_R + (Math.floor(x / 40) * 1.7 + Math.floor(y / 40) * 2.9) % (2 * Math.PI);
  return { x: x + Math.cos(a) * SWIM_R, y: y + Math.sin(a) * SWIM_R, yaw: a + Math.PI / 2 };
}
