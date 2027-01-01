/**
 * What a terrace unit stands on (ride note 3fee40d1, 2026-12-22, "floating tables" at the Beurs van Berlage). Pure.
 *
 * The raised paving is drawn 0.14 m over the relief, and every unit was lifted by that much. Where the survey has no
 * paving polygon (a square's land, a garden, a park) nothing raised is drawn, so the set hung 15 cm in the air: 26 % of
 * the units in the 25 busiest ground cells. The level is worked out offline from the same survey polygons the ground
 * draws (scripts/terraces/build.ts SurveyProbe.classesAt) and shipped as the unit row's sixth number.
 */
import { PAVEMENT_LEVEL } from '../ownGround/roadSurfaces.js';
import type { RoadClass } from '../ownGround/roadCells.js';
import type { TerracesExtract, UnitRow, Vec2 } from './extract.js';

/** 0: raised paving; 1: the carriageway plane (a parking bay); 2: bare ground, no raised surface drawn. */
export type UnitLevel = 0 | 1 | 2;

/** The level of the highest survey surface drawn at a point; none: bare ground. */
export function unitLevelOf(classes: readonly RoadClass[]): UnitLevel {
  if (classes.some(c => PAVEMENT_LEVEL.has(c))) return 0;
  return classes.length ? 1 : 2;
}

/** The unit row with its level; a level 0 row stays as short as before. */
export function withLevel(row: UnitRow, level: UnitLevel): UnitRow {
  const out: UnitRow = [row[0], row[1], row[2], row[3]];
  if (row[4] !== undefined || level || row[6]) out.push(row[4] ?? 0);
  if (level || row[6]) out.push(level);
  if (row[6]) out.push(row[6]);
  return out;
}

/** Levels every unit of an extract in place; returns how many units each level holds and how many changed. */
export function levelUnits(extract: Pick<TerracesExtract, 'terraces'>, at: (lng: number, lat: number) => Vec2, classesAt: (p: Vec2) => readonly RoadClass[]): { counts: Record<UnitLevel, number>; changed: number } {
  const counts: Record<UnitLevel, number> = { 0: 0, 1: 0, 2: 0 };
  let changed = 0;
  for (const t of extract.terraces) {
    const [ax, ay] = at(t.lng, t.lat);
    t.units = t.units.map(u => {
      const level = unitLevelOf(classesAt([ax + u[1] / 10, ay + u[2] / 10]));
      counts[level]++;
      if (level !== (u[5] ?? 0)) changed++;
      return withLevel(u, level);
    });
  }
  return { counts, changed };
}
