/**
 * The outlines of the hand-made buildings, one file per map square.
 *
 * A page reads a building's outline only when it is picked (tap or pointer), and only a building that is drawn can be
 * picked. Yet all 2,400 were in the list every visitor loads first, 0.7 of its 1.45 MB, and it grew with every building.
 * Now a square's file is fetched when a building in it is first drawn. scripts/landmarks/build-outlines.ts writes them.
 */
export interface Outline { type: 'Polygon' | 'MultiPolygon'; coordinates: unknown }
interface Placed { id: string; buildingFootprint?: Outline; surveyed?: { anchor?: readonly number[] }; footprint?: { centre?: readonly number[] } }
const ZOOM = 14;
export const OUTLINES_DIR = 'landmark-outlines';

/** The square a building's outline is kept in, by the point the building is placed at. */
export function outlineSquare(spec: Placed): string | null {
  const at = spec.surveyed?.anchor ?? spec.footprint?.centre;
  if (!at || !Number.isFinite(at[0]) || !Number.isFinite(at[1])) return null;
  const n = 2 ** ZOOM, lat = at[1] * Math.PI / 180;
  return `${ZOOM}-${Math.floor((at[0] + 180) / 360 * n)}-${Math.floor((1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * n)}`;
}

type Load = (path: string) => Promise<Record<string, Outline> | null>;
const fromSite: Load = async path => { const r = await fetch(path, { priority: 'low' } as RequestInit); return r.ok ? r.json() : null; };

export class Outlines {
  private squares = new Map<string, Record<string, Outline> | null>();
  private failures = new Map<string, number>();
  constructor(private readonly load: Load = fromSite) {}

  /** Fetch the square this building is in, once; a failed fetch is tried again for a later building, three times in all. */
  want(spec: Placed): void {
    if (spec.buildingFootprint) return;
    const square = outlineSquare(spec);
    if (!square || this.squares.has(square) || (this.failures.get(square) ?? 0) >= 3) return;
    this.squares.set(square, null);
    this.load(`./${OUTLINES_DIR}/${square}.json`).then(found => { this.squares.set(square, found ?? {}); }, () => {
      this.squares.delete(square);
      this.failures.set(square, (this.failures.get(square) ?? 0) + 1);
    });
  }

  /** The outline, or undefined while it is not here (the pick then has none, as a building without a survey). */
  of(spec: Placed): Outline | undefined {
    if (spec.buildingFootprint) return spec.buildingFootprint;
    this.want(spec);
    const square = outlineSquare(spec);
    return square ? this.squares.get(square)?.[spec.id] : undefined;
  }
}
