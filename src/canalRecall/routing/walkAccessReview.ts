/**
 * Takes ways closed to the public out of the walk-the-bike links (scripts/routing/review-walk-access.ts). A link whose
 * bridge is closed goes; a closed path in an open link is cut out of its lines. Pure.
 */
import type { LatLon, WalkBridgeLink } from './walkBridges.js';

export type ClosedWay = { id: string; why: string; line: LatLon[] };

const same = (a: LatLon, b: LatLon) => Math.abs(a[0] - b[0]) < 3e-6 && Math.abs(a[1] - b[1]) < 3e-6;
const metres = (a: LatLon, b: LatLon) => Math.hypot((a[0] - b[0]) * 111_320, (a[1] - b[1]) * 111_320 * Math.cos(a[0] * Math.PI / 180));
const length = (line: readonly LatLon[]) => line.slice(1).reduce((sum, p, i) => sum + metres(line[i], p), 0);

export function withoutClosedWays(links: readonly WalkBridgeLink[], closed: readonly ClosedWay[]): { links: WalkBridgeLink[]; dropped: WalkBridgeLink[]; trimmed: string[] } {
  const shut = new Map(closed.map(c => [c.id, c])), out: WalkBridgeLink[] = [], dropped: WalkBridgeLink[] = [], trimmed: string[] = [];
  for (const link of links) {
    if (link.bridges.some(id => shut.has(id))) { dropped.push(link); continue; }
    const gone = link.approaches.flatMap(id => shut.get(id) ?? []);
    if (!gone.length) { out.push(link); continue; }
    // A line of the link belongs to a closed way when every point of it is one of the way's.
    const paths = link.paths.filter(line => !gone.some(way => line.every(p => way.line.some(q => same(p, q)))));
    const cut = link.paths.filter(line => !paths.includes(line)).reduce((sum, line) => sum + length(line), 0);
    trimmed.push(link.id);
    out.push({ ...link, approaches: link.approaches.filter(id => !shut.has(id)), paths, lengthMetres: Math.round((link.lengthMetres - cut) * 10) / 10 });
  }
  return { links: out, dropped, trimmed };
}
