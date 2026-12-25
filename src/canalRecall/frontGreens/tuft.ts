// A tuft of leaves against a wall, half a metre across: what every plant of front-leaves-v1 is drawn with. Its middle is the
// origin, +y off the wall. Three greens, two shapes of each, so neighbours differ. Seen from the street only.
import type { CarMesh } from '../parkedCars/carModels.js';
import { FULL, LIGHT, LeafKit } from './leafKit.js';

export const TUFTS = ['deep-a', 'deep-b', 'mid-a', 'mid-b', 'light-a', 'light-b'] as const;
export type Tuft = (typeof TUFTS)[number];
export const TUFT_R = 0.36;
const cache = new Map<string, CarMesh>();
export function tuftModel(id: Tuft, lo = false): CarMesh {
  const key = `${id}${lo ? '-lo' : ''}`, hit = cache.get(key); if (hit) return hit;
  const n = TUFTS.indexOf(id), out = new LeafKit(n * 7919 + 31).tuft(TUFT_R, n >> 1, lo ? LIGHT : FULL).done(); cache.set(key, out); return out;
}
