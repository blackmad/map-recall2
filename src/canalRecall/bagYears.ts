import { plausibleYear, type BuildingFactRow } from './buildingFacts.js';

/**
 * A facts tile's `buildings` with construction years added (scripts/fill-bag-years.ts). Existing keys keep their
 * position, since the tile's `rows` (look/wallRows.ts decodeWallRows) name buildings by position; new ones go last. A
 * row that has a plausible year is never changed.
 */
export function withYears(buildings: Record<string, BuildingFactRow>, years: Record<string, number>): Record<string, BuildingFactRow> {
  const out: Record<string, BuildingFactRow> = { ...buildings };
  for (const key of Object.keys(years).sort()) {
    const year = years[key], row = out[key];
    if (!plausibleYear(year) || (row && plausibleYear(row[0]))) continue;
    out[key] = row ? [year, ...row.slice(1)] as BuildingFactRow : [year, -1, 0];
  }
  return out;
}
