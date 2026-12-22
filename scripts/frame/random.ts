/**
 * Random rides: places spread evenly over the city, so faults are met where no one has thought to look (David, 2026-12-22:
 * "ride the city randomly"). One street a grid cell; the same seed gives the same places. Pure but for the street file.
 */
import { checkedPose, type Pose } from './options.ts';

interface Way { name?: string; highway?: string; bridge?: unknown; tunnel?: unknown; path?: [number, number][]; paths?: [number, number][][] }
const STREETS = /^(residential|living_street|tertiary|secondary|unclassified|pedestrian|cycleway)$/;
/** A cell is 1.1 km square; one with fewer stretches than this is a corner of the map. */
const CELL_LAT = 0.01, CELL_LNG = 0.016, LEAST_STRETCHES = 25;

export function randomPoses(ways: readonly Way[], count: number, seed: number): Pose[] {
  let s = seed >>> 0;
  const rnd = (): number => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };
  const cells = new Map<string, { a: [number, number]; b: [number, number]; heading: number; name: string }[]>();
  for (const w of ways) {
    if (!w.name || !STREETS.test(w.highway ?? '') || w.bridge || w.tunnel) continue;
    for (const line of w.paths?.length ? w.paths : [w.path ?? []]) for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], north = (b[0] - a[0]) * 111_320, east = (b[1] - a[1]) * 111_320 * Math.cos(a[0] * Math.PI / 180);
      if (Math.hypot(north, east) <= 25) continue;
      const key = `${Math.floor(a[0] / CELL_LAT)}/${Math.floor(a[1] / CELL_LNG)}`, list = cells.get(key) ?? [];
      list.push({ a, b, heading: Math.atan2(east, north) * 180 / Math.PI, name: w.name });
      cells.set(key, list);
    }
  }
  const lists = [...cells.values()].filter(l => l.length > LEAST_STRETCHES);
  for (let i = lists.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [lists[i], lists[j]] = [lists[j], lists[i]]; }
  return lists.slice(0, count).map((list, i) => {
    const g = list[Math.floor(rnd() * list.length)], t = 0.1 + 0.3 * rnd();
    return checkedPose(`${String(i).padStart(2, '0')}-${g.name.normalize('NFD').replace(/[^A-Za-z0-9]+/g, '').slice(0, 24)}`, g.a[0] + (g.b[0] - g.a[0]) * t, g.a[1] + (g.b[1] - g.a[1]) * t, Math.round(g.heading));
  });
}
