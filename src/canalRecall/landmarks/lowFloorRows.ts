/**
 * Where the lower floor of a modelled dike house goes (scripts/landmarks/low-floor-rows.ts): given what stands on a wall over its ground, the rows of
 * openings that fit under the lowest windows. Pure.
 */
import type { WallRow } from './wallOpenings.ts';

/** A wall as a grid from its ground up, left to right as seen from outside. `other`: a surface standing in front of or behind the wall. */
export interface Seen { nx: number; ny: number; cellM: number; at: (i: number, j: number) => 'wall' | 'opening' | 'other' | 'none' }

export const LOW_ROW = {
  /** clear wall wanted over the ground (m) */ clearM: 1.35, windowW: 1, windowMaxH: 1.2, windowMinH: 0.7, gapM: 0.45, /** the lowest sill over the model's zero */ sillM: 0.18,
  /** a glazed garden door and the clear wall it needs */ doorH: 2.02, doorW: 0.92, edgeM: 0.35,
  /** one opening to so much wall where the floor above shows none */ pitchM: 2.7,
} as const;

/**
 * Windows under the ones above (their places, else evenly), one of them a garden door where there is height for it. `groundM`: the ground over the
 * model's own zero, which the rows' sills count from. Nothing where the wall is not plain, or too low.
 */
export function lowFloorRows(seen: Seen, widthM: number, groundM: number, withDoor: boolean): WallRow[] {
  const { nx, ny, cellM } = seen, edge = LOW_ROW.edgeM + LOW_ROW.windowW / 2;
  // the lowest opening's foot, and the openings' middles in the row it starts
  let first = ny;
  for (let j = 0; j < ny && first === ny; j++) for (let i = 0; i < nx; i++) if (seen.at(i, j) === 'opening') { first = j; break; }
  const clear = first * cellM - LOW_ROW.gapM;
  if (clear < LOW_ROW.clearM) return [];
  const probe = Math.min(ny - 1, first + Math.round(0.6 / cellM)), middles: number[] = [];
  if (first < ny) for (let i = 0, from = -1; i <= nx; i++) { const on = i < nx && seen.at(i, probe) === 'opening'; if (on && from < 0) from = i; if (!on && from >= 0) { if ((i - from) * cellM > 0.4) middles.push((from + i) / 2 * cellM - widthM / 2); from = -1; } }
  const even = Math.max(1, Math.round((widthM - 0.6) / LOW_ROW.pitchM));
  // panes split by a bar count as one window
  const merged = middles.reduce<number[][]>((l, m) => { const last = l.at(-1); if (last && m - last.at(-1)! < 1.15) last.push(m); else l.push([m]); return l; }, []).map(g => g.reduce((a, b) => a + b, 0) / g.length);
  let at = (merged.length ? merged : Array.from({ length: even }, (_, k) => (k + 0.5) / even * widthM - widthM / 2)).filter(m => Math.abs(m) <= widthM / 2 - edge);
  if (!at.length && widthM >= 2 * edge) at = [0];
  const plain = (m: number, w: number, foot: number, top: number) => { for (let i = Math.max(0, Math.floor((m + widthM / 2 - w / 2) / cellM)); i < Math.min(nx, Math.ceil((m + widthM / 2 + w / 2) / cellM)); i++) for (let j = Math.max(1, Math.floor(foot / cellM)); j * cellM < top; j++) if (seen.at(i, j) !== 'wall') return false; return true; };
  // a window's foot stays over the part of the model that runs on into the ground (modelFoot.ts), frame and all
  const sill = Math.max(LOW_ROW.sillM - groundM, Math.min(0.7, clear - Math.min(LOW_ROW.windowMaxH, clear - 0.45))), h = Math.min(LOW_ROW.windowMaxH, clear - sill);
  const good = h >= LOW_ROW.windowMinH ? at.filter(m => plain(m, LOW_ROW.windowW + 0.2, sill - 0.1, sill + h + 0.1)) : [];
  if (!good.length) return [];
  const r2 = (v: number) => Math.round(v * 100) / 100, rows: WallRow[] = [];
  const door = withDoor && clear >= LOW_ROW.doorH + 0.1 ? good.length > 1 && plain(good.at(-1)!, LOW_ROW.doorW + 0.2, 0.3, LOW_ROW.doorH + 0.2) ? good.at(-1)! : null : null, panes = good.filter(m => m !== door);
  if (panes.length) rows.push({ sill: r2(groundM + sill), h: r2(h), w: LOW_ROW.windowW, n: panes.length, at: panes.map(r2) });
  if (door !== null) rows.push({ sill: r2(groundM + 0.12), h: LOW_ROW.doorH, w: LOW_ROW.doorW, n: 1, kind: 'door', fill: 'glass', at: [r2(door)] });
  return rows;
}
