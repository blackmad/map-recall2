/**
 * Stone setts ("kinderkopjes": the Dam, the Spui, the Westermarkt, most of IJburg's streets), drawn in the packed-scan form
 * of scannedSurfaces.ts: tone, normal x, normal y, warmth. Courses of one height, stones of uneven length, domed tops, wide
 * joints. Neutral: the tone averages 1 and the colour comes from the surface's look. Nothing to download. Pure.
 */
import { SCAN_TONE_ONE } from './scannedSurfaces.js';

/** Sixteen courses before the pattern repeats. */
export const SETT_SCAN = { px: 512, metres: 2.4 } as const;
const COURSES = 16, PER_COURSE = 12, JOINT_M = 0.013, ROUND_M = 0.035, JOINT_TONE = 0.66, PER_STONE = 0.13, GRAIN = 0.035, DOME = 70, WARM = 18;

export function settScan(px: number = SETT_SCAN.px): Uint8Array {
  let seed = 11;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const size = SETT_SCAN.metres, height = size / COURSES, m = size / px, light = new Float32Array(px * px), out = new Uint8Array(px * px * 4);
  // Each course: where its stones begin, off by up to a third of a stone from an even spacing, half a stone from the course below.
  const courses = Array.from({ length: COURSES }, (_, r) => {
    const step = size / PER_COURSE, from = Array.from({ length: PER_COURSE }, (_, k) => (k + (r % 2) * 0.5 + (rnd() - 0.5) * 0.5) * step);
    return from.map((a, k) => ({ a, b: k + 1 < PER_COURSE ? from[k + 1] : from[0] + size, tone: (rnd() + rnd() - 1) * PER_STONE, warm: (rnd() + rnd() - 1) * WARM }));
  });
  let sum = 0;
  for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
    const X = (x + 0.5) * m, Y = (y + 0.5) * m, r = Math.floor(Y / height), course = courses[r], i = y * px + x;
    const at = X < course[0].a ? X + size : X >= course[0].a + size ? X - size : X, s = course.find(c => at >= c.a && at < c.b)!, w = s.b - s.a, u = at - s.a, v = Y - r * height;
    // Distance to the stone's edge, its corners rounded.
    const cx = Math.max(0, ROUND_M - Math.min(u, w - u)), cy = Math.max(0, ROUND_M - Math.min(v, height - v)), d = ROUND_M - Math.hypot(cx, cy);
    const joint = Math.max(0, Math.min(1, (JOINT_M / 2 + m / 2 - d) / m)), top = 1 - joint;
    light[i] = 1 + top * (s.tone + (rnd() - 0.5) * 2 * GRAIN) - joint * (1 - JOINT_TONE); sum += light[i];
    const nx = 2 * u / w - 1, ny = 2 * v / height - 1;
    out[i * 4 + 1] = Math.round(128 + top * DOME * nx * Math.abs(nx)); out[i * 4 + 2] = Math.round(128 + top * DOME * ny * Math.abs(ny));
    out[i * 4 + 3] = Math.round(128 + top * s.warm);
  }
  const mean = sum / (px * px);
  for (let i = 0; i < px * px; i++) out[i * 4] = Math.max(0, Math.min(255, Math.round(light[i] / mean * SCAN_TONE_ONE)));
  return out;
}
