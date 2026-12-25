/**
 * Pieces of one building. A pand a road runs through (`passage:<pand>:n`, buildingPassages.ts), a tower standing on its
 * podium (`tower:<pand>`, towerPodium.ts) and a pand cut into its measured parts (`part:<pand>:n`, bagGaps.ts) are several
 * tile features. Each keeps an id of its own for hiding and picking, and names its building in `pand`.
 *
 * What is known of the building (its year, its row's brick, its roof, its measured wall) and what is drawn by lot for it
 * (wall family, window cell, roof kind) belong to the building, not to the piece: keyed on the piece's id, 478 passage
 * buildings had no year and drew one colour left of the road, another right of it and a third over it (2026-12-22,
 * Ten Katestraat 73-99 around De Hallen's entrance).
 */
import { pieceOwnerId } from './buildingFacts.js';

const PIECE = /^(?:passage|tower|part):/;

/**
 * The id of the building a feature belongs to: `pand` for a piece, `pieceOf` for a piece mapped by its own outline
 * (scripts/settle-osm-pieces.ts), its own id for every other feature.
 */
export function wholePandId(p: Record<string, unknown> | null | undefined): string {
  if (typeof p?.pieceOf === 'string' && p.pieceOf) return pieceOwnerId(p.pieceOf);
  const id = String(p?.id ?? '');
  return PIECE.test(id) && typeof p?.pand === 'string' && p.pand ? p.pand : pieceOwnerId(id);
}
/** Is the feature a piece of a building? */
export const isPandPiece = (p: Record<string, unknown> | null | undefined): boolean => wholePandId(p) !== String(p?.id ?? '');

type PieceFeature = { properties: Record<string, unknown>; geometry: unknown };
const ringsOf = (geometry: unknown): number[][][] => {
  const g = geometry as { type?: string; coordinates?: any } | null;
  return g?.type === 'Polygon' ? [g.coordinates?.[0] ?? []] : g?.type === 'MultiPolygon' ? (g.coordinates ?? []).map((q: number[][][]) => q[0] ?? []) : [];
};
const ringAreaM2 = (ring: number[][]): number => {
  const kx = 111_320 * Math.cos((ring[0]?.[1] ?? 0) * Math.PI / 180), ky = 110_540;
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) sum += ring[j][0] * kx * ring[i][1] * ky - ring[i][0] * kx * ring[j][1] * ky;
  return Math.abs(sum) / 2;
};

/**
 * Stamp the whole building's middle and floor area on its pieces, `pandAt` ("lng,lat") and `pandAreaM2`: a pick that
 * looks at where a building stands (the measured walls near it, its buurt) or how large it is (flats or a house) has to
 * give every piece the same answer. The building is the tile feature that carries the pand's own id (a podium under its
 * tower), else its pieces together; the pieces of one pand are in one tile. Runs in the tile enricher.
 */
export function stampPandPieces(features: readonly PieceFeature[]): void {
  const pieces = new Map<string, PieceFeature[]>();
  for (const f of features) if (isPandPiece(f.properties)) { const k = wholePandId(f.properties); pieces.get(k)?.push(f) ?? pieces.set(k, [f]); }
  if (!pieces.size) return;
  const hosts = new Map(features.filter(f => pieces.has(String(f.properties?.id ?? ''))).map(f => [String(f.properties.id), f]));
  for (const [pand, own] of pieces) {
    const host = hosts.get(pand), rings = (host ? [host] : own).flatMap(f => ringsOf(f.geometry)).filter(r => r.length > 3);
    if (!rings.length) continue;
    const points = rings.flat(), mean = (k: 0 | 1) => points.reduce((s, q) => s + q[k], 0) / points.length;
    const at = `${mean(0).toFixed(6)},${mean(1).toFixed(6)}`, area = Math.round(rings.reduce((s, r) => s + ringAreaM2(r), 0));
    for (const f of own) { f.properties.pandAt = at; f.properties.pandAreaM2 = area; }
  }
}
/** The building's middle as stamped on a piece; null for every other feature. */
export function pandAtOf(p: Record<string, unknown> | null | undefined): [number, number] | null {
  const at = typeof p?.pandAt === 'string' ? p.pandAt.split(',').map(Number) : [];
  return at.length === 2 && at.every(Number.isFinite) ? [at[0], at[1]] : null;
}
/** The building's floor area as stamped on a piece; null for every other feature. */
export const pandAreaOf = (p: Record<string, unknown> | null | undefined): number | null => typeof p?.pandAreaM2 === 'number' ? p.pandAreaM2 : null;
