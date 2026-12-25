/**
 * OpenStreetMap outlines the tiles draw instead of the register's (tier 2) with no height, no storeys: every one
 * stood at the 9 m default, so the VUmc clinic (23 m) and the Parnassustoren (57 m) were as low as a terraced house
 * and an 8 m2 bay on Joke Smitstraat stood as an orange tower beside its own two-storey house (2026-12-22, ride 10).
 * measure-guessed-heights.ts does the same for the outlines the register does not hold (tier 4).
 *
 * The survey (scripts/settle-osm-pieces.ts) hands each outline over with what surrounds it; the rule here decides.
 */
import { MIXED_RIDGE_M, osmHeightGuessed } from './bagGaps.js';
import { AHN4_FLIGHT_YEAR, chooseGuessedHeight } from './guessedHeights.js';
import { SMALL_AREA_M2 } from './newBuildGaps.js';
import type { AhnHeights } from './bagGaps.js';

/** Under this an outline is a column or a corner of a bay, never a building. */
export const COLUMN_M2 = 1.5;
/** A column this near a raised part carries it. */
export const CARRIES_WITHIN_M = 3;
/** An outline mapped as `layer=1` up to this size, against its building, is an upper storey that sticks out. */
export const OVERHANG_MAX_M2 = 40;
/** Where such a storey starts, and the lowest building that has one. */
export const OVERHANG_START_M = 3, OVERHANG_MIN_TOP_M = 5.5;
/** Storeys against the laser: from this size, and this far under the roof it saw. */
export const STOREYS_MIN_M2 = 60, STOREYS_OFF_M = 3;
/** Outlines filled this far by mapped parts are drawn by those parts; their own height is left alone. */
export const DRAWN_BY_PARTS = 0.5;

export interface PieceHost { id: string; height: number }
export interface PieceInput {
  tags: Record<string, unknown>;
  areaM2: number;
  /** Years: OpenStreetMap's start_date, else the register's; NaN unknown, Infinity still being built. */
  built: number;
  ahn4: AhnHeights | null;
  /** The register building's height in 3DBAG, asked only for buildings newer than the 2020 flight. */
  bag3d: number | null;
  /** The building this outline is a piece of (same register number, touching), or for a sliver the one it touches. */
  host: PieceHost | null;
  /** The underside of a raised part over or within CARRIES_WITHIN_M of a column. */
  raisedM: number | null;
  /** The lowest raised part right over a column, for one that stands against a building: it ends there. */
  overM?: number | null;
  /** Drawn from its storeys alone (3 m each, no stated height), nothing else mapped on or over it: that height. */
  storeysM?: number | null;
  /** Share of the outline covered by other mapped outlines inside it. */
  partsShare: number;
}
export type PieceSource = 'ahn-dsm-p70' | 'ahn-low' | '3dbag-p70' | 'osm-piece' | 'osm-column';
export type PieceFix = { drop: 'lock wall' | 'loose column' } | { height: number; heightSource: PieceSource; minHeight?: number; eaves?: number; ridge?: number };

const r2 = (v: number) => Math.round(v * 100) / 100;
const isRoof = (t: Record<string, unknown>) => t.building === 'roof' || t['building:part'] === 'roof';

/** null: nothing better than the default is known (or the outline states its height). */
export function settlePiece(p: PieceInput): PieceFix | null {
  if (p.tags.building === 'lock_wall') return { drop: 'lock wall' };
  // Storeys of offices, hospitals and labs are 3.6 to 4.5 m: Science Park 904 stood at 15 m for 24. Only ever up: a roof
  // the flight saw lower than the storeys say is an older building, or an open court.
  if (p.storeysM && p.ahn4 && p.areaM2 >= STOREYS_MIN_M2 && !(p.built >= AHN4_FLIGHT_YEAR) && p.ahn4.height - p.storeysM >= STOREYS_OFF_M && p.ahn4.ridge - p.ahn4.height < MIXED_RIDGE_M) {
    return { height: r2(p.ahn4.height), heightSource: 'ahn-dsm-p70', ...(p.ahn4.eaves >= 2 ? { eaves: p.ahn4.eaves } : {}), ...(p.ahn4.ridge > p.ahn4.height ? { ridge: r2(p.ahn4.ridge) } : {}) };
  }
  if (!osmHeightGuessed(p.tags) || isRoof(p.tags) || p.partsShare >= DRAWN_BY_PARTS) return null;
  if (p.areaM2 < COLUMN_M2 && !p.host) return p.raisedM ? { height: r2(p.raisedM), heightSource: 'osm-column' } : { drop: 'loose column' };
  // Eleven columns ran up their building's whole front, 28 m through a canopy at 4 m (Overhoeks, 2026-12-25).
  if (p.areaM2 < COLUMN_M2 && p.host && p.overM && p.overM < p.host.height) return { height: r2(p.overM), heightSource: 'osm-column' };
  const own = p.areaM2 < COLUMN_M2 ? null : chooseGuessedHeight({ tags: p.tags, built: p.built, areaM2: p.areaM2, ahn4: p.ahn4, ahn5: null, ahn5Year: 2023 });
  const measured: PieceFix | null = own
    ? { height: own.height, heightSource: own.source === 'low' ? 'ahn-low' : 'ahn-dsm-p70', ...(own.eaves ? { eaves: own.eaves } : {}), ...(own.ridge ? { ridge: own.ridge } : {}) }
    : p.bag3d && p.bag3d >= 2 ? { height: r2(p.bag3d), heightSource: '3dbag-p70' }
    : p.host ? { height: p.host.height, heightSource: 'osm-piece' } : null;
  if (!measured || !('height' in measured)) return null;
  // A sliver reads the roof of whatever hangs over it: never taller than its own building.
  if (p.host && p.areaM2 < SMALL_AREA_M2 && measured.height > p.host.height) return { height: p.host.height, heightSource: 'osm-piece', ...raisedStart(p, p.host.height) };
  return { ...measured, ...raisedStart(p, measured.height) };
}
const raisedStart = (p: PieceInput, top: number): { minHeight?: number } =>
  Number(p.tags.layer) === 1 && p.host && p.areaM2 <= OVERHANG_MAX_M2 && top >= OVERHANG_MIN_TOP_M ? { minHeight: OVERHANG_START_M } : {};

/** Outlines that are a building of their own beside another, whatever number they carry. */
const OWN_BUILDING = new Set(['shed', 'garage', 'garages', 'carport', 'houseboat', 'boat', 'roof', 'windmill', 'service', 'kiosk', 'greenhouse']);
/** Whether a touching, larger outline is the building this one belongs to: same register number, or a sliver against it. */
export function isPieceOf(tags: Record<string, unknown>, areaM2: number, hostRef: string | null, hostAreaM2: number): boolean {
  if (isRoof(tags) || OWN_BUILDING.has(String(tags.building)) || hostAreaM2 <= areaM2) return false;
  const ref = tags['ref:bag'] ? String(tags['ref:bag']).padStart(16, '0') : null;
  return ref && hostRef ? ref === hostRef : areaM2 < 4 && hostAreaM2 >= 20;
}
