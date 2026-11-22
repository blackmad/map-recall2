/**
 * A large intent's measured shader window grid on its unlisted walls (`otherWallsGrid`, lane large-ordinary-20261122).
 *
 * Since the blank-walls rule (otherWalls.ts) every wall no `walls[]` group lists paints the city look's stock shader
 * grid: one 1.3 x 1.6 m window per 3.0 m bay and 3.2 m storey, pale frame, on any building. The large-buildings lane
 * (2026-11-20) found the next lever was the building's own window size and rhythm. This states it per wall direction,
 * read off a rectified panorama crop of that side, in the intent's language: shares and counts, never metres (the
 * intent contract, largeIntent.ts COORDINATE_KEYS). The fit turns it into metres on the 3DBAG shell:
 *
 *   upper storey = top of the side's tallest panel / (groundRatio + storeys - 1); ground = groundRatio x upper;
 *   bay = pitch x upper; window w = share of the bay (1 = a continuous ribbon), h and sill = shares of the storey.
 *
 * It also states the wall itself where the crop shows a different colour or material from the house palette (a blue
 * sheet-metal flank, a pale concrete rear): `wall.colour` is drawn as measured, `wall.material` picks the cell.
 * Absent: the stock grid, byte-identical.
 */
import { gridForBearing, packWindowGrid, type PackedWindowGrid, type ShaderGridLook, type ShaderWindowGrid } from '../look/windowGridSpec.ts';

/** A window in shares: `w` of the bay pitch (1 = ribbon), `h` and `sill` of the storey height. */
export interface GridLookIntent { w: number; h: number; sill: number; panes?: { cols: number; rows: number } }

/** The wall behind the grid: brick keeps the brick cell, render the stucco cell, panel the smooth stone cell (concrete, sheet metal). */
export const GRID_WALL_MATERIALS = ['brick', 'render', 'panel'] as const;
export type GridWallMaterial = (typeof GRID_WALL_MATERIALS)[number];

export interface OtherWallsGridIntent {
  /** The crop it was read from: an id in the intent's `sources`. */
  source: string;
  /** Outward bearings (degrees) of the walls it paints, each within 30 degrees; absent: every grid wall no other entry claims. */
  bearings?: number[];
  /** Storeys on the photographed side from the pavement to the eaves, the ground storey included. */
  storeys: number;
  /** Ground storey height over the upper storey height (default 1). */
  groundRatio?: number;
  /** Window axis pitch over the upper storey height (a 3.0 m bay on 3.2 m storeys is 0.94). */
  pitch: number;
  /** Window rows drawn, the ground row included (default: every storey, none above the eaves line). */
  rows?: number;
  window: GridLookIntent;
  /** The ground storey's window, `blank` for a closed plinth; absent: the upper window. */
  groundWindow?: GridLookIntent | 'blank';
  /** Frame paint, #rrggbb. */
  frame?: string;
  /** The wall on those sides as the crop shows it. */
  wall?: { colour: string; material?: GridWallMaterial };
  by: 'eye' | 'pixel';
  note?: string;
}

const HEX = /^#[0-9a-f]{6}$/i;
const num = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;

function lookProblems(v: unknown, at: string): string[] {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return [`${at}: {w, h, sill, panes?} (shares)`];
  const l = v as Record<string, unknown>, p: string[] = [];
  if (!num(l.w, 0.05, 1)) p.push(`${at}.w: 0.05-1 of the bay`);
  if (!num(l.h, 0.05, 1)) p.push(`${at}.h: 0.05-1 of the storey`);
  if (!num(l.sill, 0, 0.95)) p.push(`${at}.sill: 0-0.95 of the storey`);
  if (num(l.h, 0, 1) && num(l.sill, 0, 1) && l.h + l.sill > 1 + 1e-6) p.push(`${at}: sill + h over the storey`);
  if (l.panes !== undefined) {
    const q = l.panes as Record<string, unknown> | null;
    if (!q || typeof q !== 'object' || !(Number.isInteger(q.cols) && num(q.cols, 1, 15)) || !(Number.isInteger(q.rows) && num(q.rows, 1, 15)) || Object.keys(q).some(k => k !== 'cols' && k !== 'rows')) p.push(`${at}.panes: {cols 1-15, rows 1-15}`);
  }
  for (const k of Object.keys(l)) if (!['w', 'h', 'sill', 'panes'].includes(k)) p.push(`${at}.${k}: unknown field (w, h, sill, panes)`);
  return p;
}

/** Problems with `otherWallsGrid` (empty = valid). */
export function otherWallsGridProblems(v: unknown, sources: readonly string[]): string[] {
  if (v === undefined) return [];
  if (!Array.isArray(v) || !v.length) return ['otherWallsGrid: a non-empty list'];
  const p: string[] = [];
  v.forEach((x, i) => {
    const at = `otherWallsGrid[${i}]`;
    if (!x || typeof x !== 'object' || Array.isArray(x)) { p.push(`${at}: an object`); return; }
    const g = x as Record<string, unknown>;
    if (typeof g.source !== 'string' || !sources.includes(g.source)) p.push(`${at}.source: the id of one of the intent's sources (the crop it was read from)`);
    if (g.bearings !== undefined && !(Array.isArray(g.bearings) && g.bearings.length && g.bearings.every(b => num(b, 0, 360)))) p.push(`${at}.bearings: a list of 0-360 degrees`);
    if (!(Number.isInteger(g.storeys) && num(g.storeys, 1, 40))) p.push(`${at}.storeys: 1-40`);
    if (g.groundRatio !== undefined && !num(g.groundRatio, 0.6, 3)) p.push(`${at}.groundRatio: 0.6-3`);
    if (!num(g.pitch, 0.2, 5)) p.push(`${at}.pitch: 0.2-5 storey heights`);
    if (g.rows !== undefined && !(Number.isInteger(g.rows) && num(g.rows, 1, 40))) p.push(`${at}.rows: 1-40`);
    p.push(...lookProblems(g.window, `${at}.window`));
    if (g.groundWindow !== undefined && g.groundWindow !== 'blank') p.push(...lookProblems(g.groundWindow, `${at}.groundWindow`));
    if (g.frame !== undefined && !(typeof g.frame === 'string' && HEX.test(g.frame))) p.push(`${at}.frame: #rrggbb`);
    if (g.wall !== undefined) {
      const w = g.wall as Record<string, unknown> | null;
      if (!w || typeof w !== 'object' || typeof w.colour !== 'string' || !HEX.test(w.colour)) p.push(`${at}.wall.colour: #rrggbb`);
      else if (w.material !== undefined && !(GRID_WALL_MATERIALS as readonly unknown[]).includes(w.material)) p.push(`${at}.wall.material: ${GRID_WALL_MATERIALS.join('|')}`);
      if (w && typeof w === 'object') for (const k of Object.keys(w)) if (k !== 'colour' && k !== 'material') p.push(`${at}.wall.${k}: unknown field (colour, material)`);
    }
    if (g.by !== 'eye' && g.by !== 'pixel') p.push(`${at}.by: eye|pixel`);
    if (g.note !== undefined && typeof g.note !== 'string') p.push(`${at}.note: string`);
    for (const k of Object.keys(g)) if (!['source', 'bearings', 'storeys', 'groundRatio', 'pitch', 'rows', 'window', 'groundWindow', 'frame', 'wall', 'by', 'note'].includes(k)) p.push(`${at}.${k}: unknown field`);
  });
  const unbounded = v.filter(x => x && typeof x === 'object' && !(x as OtherWallsGridIntent).bearings).length;
  if (unbounded > 1) p.push('otherWallsGrid: at most one entry without bearings (the fallback)');
  return p;
}

const look = (l: GridLookIntent, bayM: number, storeyM: number): ShaderGridLook => ({ w: l.w * bayM, h: l.h * storeyM, sill: l.sill * storeyM, ...(l.panes ? { panes: { ...l.panes } } : {}) });

/** The grid in metres on a side whose main panel tops out `eavesM` over the ground. */
export function otherWallsGridMetres(g: OtherWallsGridIntent, eavesM: number): ShaderWindowGrid {
  const ratio = g.groundRatio ?? 1, upper = eavesM / (ratio + g.storeys - 1), ground = ratio * upper, bay = g.pitch * upper;
  return {
    bayM: bay, storeyM: ratio === 1 ? [upper] : [ground, upper], rows: g.rows ?? g.storeys,
    default: look(g.window, bay, upper),
    ...(g.groundWindow === 'blank' ? { ground: 'blank' as const } : g.groundWindow ? { ground: look(g.groundWindow, bay, ground) } : {}),
    ...(g.frame ? { frame: g.frame } : {}),
  };
}

/** One fitted entry: the slot its walls take, the packed grid, its wall colour and cell. */
export type OtherWallsGridFit = { slot: string; bearings?: number[]; packed: PackedWindowGrid; metres: ShaderWindowGrid; eavesM: number; wallHex?: string; material?: 'brick' | 'stucco' | 'stone' };

/** The slot of grid entry `k` (WINDOW_GRID_WALL_SLOT `wall@grid` plus its number). */
export const gridSlotOf = (k: number) => `wall@grid${k + 1}`;

/** Wall cell per material (largeCompile largeMaterialSlot reads `slotMaterial[slot]`). */
const CELL: Record<GridWallMaterial, 'brick' | 'stucco' | 'stone'> = { brick: 'brick', render: 'stucco', panel: 'stone' };

/**
 * Fit the entries to the unlisted grid panels: each panel goes to the entry for its outward bearing
 * (`gridForBearing`), and each entry's storey height comes from the tallest panel it claims.
 * `panels` are the grid panels (bearing, top over the ground, area). Returns the fits and the entry index per panel (-1: none, the stock grid).
 */
export function fitOtherWallsGrid(grids: readonly OtherWallsGridIntent[], panels: readonly { bearing: number; topM: number; area: number }[]): { fits: (OtherWallsGridFit | null)[]; entryOf: number[] } {
  const entryOf = panels.map(p => gridForBearing(grids, p.bearing));
  const fits = grids.map((g, k) => {
    const own = panels.filter((_, i) => entryOf[i] === k);
    if (!own.length) return null;
    // the eaves of the side: the tallest panel it claims (`storeys` is counted on the photographed full-height wall;
    // a low wing under the same bearing keeps the rhythm and just ends lower)
    const eavesM = Math.max(...own.map(p => p.topM));
    const metres = otherWallsGridMetres(g, eavesM);
    return { slot: gridSlotOf(k), ...(g.bearings ? { bearings: [...g.bearings] } : {}), packed: packWindowGrid(metres), metres, eavesM, ...(g.wall ? { wallHex: g.wall.colour, ...(g.wall.material ? { material: CELL[g.wall.material] } : {}) } : {}) };
  });
  return { fits, entryOf };
}
