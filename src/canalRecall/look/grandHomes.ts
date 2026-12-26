/**
 * Which homes have a grand living room (look/homeGrand.ts): a share of the houses in the costly neighbourhoods, from the
 * public average home value of each (grandHomes.data.ts, written by scripts/home-rooms/grand-homes.ts): none up to 600,000
 * euros, nine in ten from 1,050,000. Which houses is a hash of the building's number: nothing is known about any one home.
 */
import { GRAND_AREAS } from './grandHomes.data.js';

type Area = { name: string; share: number; ring: number[]; box: [number, number, number, number] };
let areas: Area[] | undefined;
const all = (): Area[] => areas ??= GRAND_AREAS.map(([name, share, steps]) => {
  const ring = [...steps], box: Area['box'] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < ring.length; i += 2) {
    if (i) { ring[i] += ring[i - 2]; ring[i + 1] += ring[i - 1]; }
    box[0] = Math.min(box[0], ring[i]); box[1] = Math.min(box[1], ring[i + 1]); box[2] = Math.max(box[2], ring[i]); box[3] = Math.max(box[3], ring[i + 1]);
  }
  return { name, share, ring, box };
});

/** The costly neighbourhood at a point, if it is in one. */
export function grandAreaAt(lng: number, lat: number): { name: string; share: number } | null {
  const x = lng * 1e5, y = lat * 1e5;
  for (const a of all()) {
    if (x < a.box[0] || y < a.box[1] || x > a.box[2] || y > a.box[3]) continue;
    let inside = false; const r = a.ring;
    for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < r[i] + (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1])) inside = !inside;
    if (inside) return a;
  }
  return null;
}

/** FNV-1a of the building's number, 0 to 1. */
const chance = (id: string): number => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); h ^= h >>> 15; return (Math.imul(h, 2246822519) >>> 0) / 4294967296; };
export const isGrandHome = (pandId: string, lng: number, lat: number): boolean => { const a = grandAreaAt(lng, lat); return !!a && chance(`grand${pandId}`) < a.share; };
