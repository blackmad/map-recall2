/**
 * Cycle paths the game draws and the riding network left out (2026-12-23). The routing extract is older than the map the
 * ground is drawn from, so 227 pieces of red cycle path inside the network lay there with no way on them: the bike slid
 * along their edge. The OSM ways that run on them (`stage-red-paths.ts`: at least RED_SHARE of the way on a drawn cycle
 * path, no sign or tag against bikes) ship as a small extract of their own, appended after the alleys so every way
 * before them keeps its index; they carry no name, so they are never a quiz street.
 */
import { isParkPathCandidate, NO_CYCLING_SIGN } from './bikeAccess.ts';
import { parkPathWays, type LatLon, type ParkPathLoaderWay } from './parkPaths.ts';

export interface RedPathWay { /** `red_<osm way id>`, with `_<n>` for a piece between two junctions. */ id: string; osm: string; highway: string; path: LatLon[] }
export interface RedPathsExtract { version: 1; generatedAt: string; source: string; ways: RedPathWay[] }

export const RED_PATHS_EXTRACT = 'red-paths-v1.json';
/** The part of a way that must lie on a drawn cycle path, asked every RED_STEP_M. */
export const RED_SHARE = 0.6, RED_STEP_M = 2;

/** On unless `?redPaths=0`. */
export const redPathsEnabled = (search: string): boolean => !/[?&]redPaths=(0|false|off)\b/i.test(search || '');

const DENIED = new Set(['no', 'private', 'customers', 'use_sidepath']);
/** A way a bike may take when it is drawn as a cycle path: a cycleway, or a footway or path open to bikes. */
export function isRedPathCandidate(tags: Readonly<Record<string, string | undefined>>): boolean {
  if (tags.highway !== 'cycleway') return isParkPathCandidate(tags);
  if (DENIED.has(tags.bicycle || '') || (DENIED.has(tags.access || '') && !tags.bicycle)) return false;
  return !(tags.traffic_sign && NO_CYCLING_SIGN.test(tags.traffic_sign)) && tags.area !== 'yes' && tags.indoor !== 'yes' && !(tags.level && tags.level !== '0');
}

/** The part of a line, 0 to 1, that `red` says lies on a drawn cycle path. Metres in, scene axes. */
export function redShare(line: readonly (readonly [number, number])[], red: (x: number, y: number) => boolean): number {
  let on = 0, all = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(l / RED_STEP_M));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; all += l / n; if (red(ax + (bx - ax) * t, ay + (by - ay) * t)) on += l / n; }
  }
  return all ? on / all : 0;
}

/** The loader's ways: a cycle path's corridor, no name. */
export const redPathWays = (extract: Pick<RedPathsExtract, 'ways'> | null | undefined): ParkPathLoaderWay[] =>
  parkPathWays(extract).map(w => ({ ...w, tags: { ...w.tags, highway: 'cycleway' }, highway: 'cycleway' }));
