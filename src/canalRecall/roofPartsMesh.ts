/** The mesher's side of a building with more than one height (roofParts.ts): one MeshBuilding per piece. */
import type { MeshBuilding } from './threeBuildingMesh.js';
import { roofPartsOn, unpackRoofParts, type RoofPiece } from './roofParts.js';

const M_LAT = 111_320;
type Point = readonly [number, number];

/** Below this a piece has no room for a storey: a plain plinth, deck or bicycle shed. */
export const PLAIN_PIECE_M = 2.6;

/** Has separate parts the mesher may take: a landmark kit, a house row and a walk-in shop's walls are drawn as one. */
export const takesRoofParts = (properties: Readonly<Record<string, unknown>> | undefined): boolean =>
  !!properties?.roofParts && roofPartsOn() && !properties.kitWall && !properties.kitRoof && !properties.frontCarrier
  && !properties.rowSeries && !(Array.isArray(properties.retailBays) && properties.retailBays.length);

/** Roofs that follow the outline at one level; every other kind is pitched over the footprint. */
const LEVEL_ROOFS: ReadonlySet<string> = new Set(['parapet', 'sawtooth']);
const PITCHED_SHARE = 0.6;

/** Area of a ring in square degrees; only ever compared with another ring of the same building. */
const ringArea = (r: readonly number[][]): number => Math.abs(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + (p[0] - r[0][0]) * (q[1] - r[0][1]) - (q[0] - r[0][0]) * (p[1] - r[0][1]); }, 0)) / 2;

/** From the point p to the stretch a-b. */
function toSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2)) : 0;
  return Math.hypot(ax + dx * t - px, ay + dy * t - py);
}

/** Metres from `at` to the nearest wall of `polygons` that is also a wall of the whole outline. */
function outerWallDistance(polygons: number[][][][], outline: number[][][][], at: Point): number {
  const kx = M_LAT * Math.cos(at[1] * Math.PI / 180);
  // Numbers in one list, not a pair of points per wall: this runs for every piece of every building with parts.
  const walls: number[] = [];
  for (const rings of outline) for (const ring of rings) for (let i = 1; i < ring.length; i++) {
    const p = ring[i - 1], q = ring[i];
    walls.push((p[0] - at[0]) * kx, (p[1] - at[1]) * M_LAT, (q[0] - at[0]) * kx, (q[1] - at[1]) * M_LAT);
  }
  let best = Infinity;
  for (const rings of polygons) for (const ring of rings) for (let i = 1; i < ring.length; i++) {
    const p = ring[i - 1], q = ring[i], ax = (p[0] - at[0]) * kx, ay = (p[1] - at[1]) * M_LAT, bx = (q[0] - at[0]) * kx, by = (q[1] - at[1]) * M_LAT;
    const midX = (ax + bx) / 2, midY = (ay + by) / 2;
    let outer = false;
    for (let w = 0; w < walls.length && !outer; w += 4) outer = toSegment(midX, midY, walls[w], walls[w + 1], walls[w + 2], walls[w + 3]) < 0.2;
    if (outer) best = Math.min(best, toSegment(0, 0, ax, ay, bx, by));
  }
  return best;
}

const insideRing = (p: Point, ring: readonly number[][]): boolean => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const inPiece = (p: Point, piece: RoofPiece): boolean => piece.polygons.some(rings => rings.filter(ring => insideRing(p, ring)).length % 2 === 1);

/** Measured roof furniture is metres from the outline's first corner; give each piece what stands on it, from its own. */
function furnitureOn(roof: NonNullable<MeshBuilding['measuredRoof']>, from: readonly number[], piece: RoofPiece): MeshBuilding['measuredRoof'] {
  const to = piece.polygons[0][0][0], kx = M_LAT * Math.cos(from[1] * Math.PI / 180);
  const furniture = roof.furniture.filter(it => inPiece([from[0] + it.e / kx, from[1] + it.n / M_LAT], piece))
    .map(it => ({ ...it, e: it.e - (to[0] - from[0]) * kx, n: it.n - (to[1] - from[1]) * M_LAT }));
  return furniture.length ? { furniture, terrace: false } : undefined;
}

/** The piece a business at `at` fronts from. */
const pieceAt = (pieces: readonly RoofPiece[], outline: number[][][][], at: Point): number => {
  const d = pieces.map(piece => outerWallDistance(piece.polygons, outline, at));
  return d.reduce((best, v, i) => v < d[best] - 0.05 ? i : best, 0);
};

/**
 * One drawn building per piece, each from the ground to its own top, or `[b]`
 * when the pand has one height or a drawing of its own (a surveyed envelope, a
 * landmark kit's walls, a house row's series). Every piece keeps the pand's
 * wall, window style and dice; the main piece keeps its roof. A shop stays with
 * the piece whose street wall it stands at; the rest draw the ground floor the
 * pand would have without a shop.
 */
export function withRoofParts(b: MeshBuilding, properties: Readonly<Record<string, unknown>> | undefined): MeshBuilding[] {
  if (!properties || !takesRoofParts(properties)) return [b];
  if (b.surveyedEnvelope || b.gardenRoom || b.rowSeries || b.industrial?.kind === 'tank') return [b];
  const read = unpackRoofParts(properties.roofParts, b.polygons[0]?.[0]?.[0]);
  if (!read || !b.lid) return [b];
  // The mesher roofs one outline, so a main piece in two halves (a tall middle between low wings) is two buildings.
  const halves = [...read[0].polygons].sort((p, q) => ringArea(q[0]) - ringArea(p[0]));
  const pieces = [...halves.map(p => ({ ...read[0], polygons: [p] })), ...read.slice(1)];
  // A pitched roof was read off the whole footprint and its one height. Where the main piece is much less than that, or
  // stands at another height, its top is its wall top.
  const all = read.flatMap(p => p.polygons).reduce((sum, p) => sum + ringArea(p[0]), 0);
  const roofed = !b.roof || LEVEL_ROOFS.has(b.roof.plan.kind) || (halves.length === 1 && read[0].heightM === null && ringArea(halves[0][0]) >= PITCHED_SHARE * all);
  const outline = b.polygons, home = (at: Point | undefined) => at ? pieceAt(pieces, outline, at) : -1;
  const units = b.retailFront?.units ?? [], mid = (s: readonly number[]): Point => [(s[0] + s[2]) / 2, (s[1] + s[3]) / 2];
  const front = home(b.retailFront?.at), chain = home(b.chain?.at), signature = home(b.signature?.at);
  const unitHome = units.map(u => home(mid(u.s))), glassHome = b.specGlass ? Math.max(front, 0) : -1;
  const anchorHome = (b.shopRun?.anchors ?? []).map(at => home(at));
  // A shop front nobody can place (a busy stretch's guess) stays on every piece, as it stayed on every wall.
  const placed = front >= 0 || chain >= 0 || signature >= 0 || anchorHome.length > 0 || unitHome.length > 0;
  return pieces.map((piece, i): MeshBuilding => {
    // The main roof keeps its eaves the same distance under the piece's top as under the published height.
    const published = Number(properties.height) || b.heightM;
    const main = i < halves.length, peak = piece.heightM ?? published;
    const top = main && roofed ? Math.max(b.heightM + peak - published, b.minHeightM + 1) : peak;
    const out: MeshBuilding = { ...b, polygons: piece.polygons, heightM: top, partOf: b.id, planM2: all * M_LAT * M_LAT * Math.cos(outline[0][0][0][1] * Math.PI / 180) };
    if (!roofed) out.roof = undefined;
    if (b.measuredRoof) out.measuredRoof = furnitureOn(b.measuredRoof, outline[0][0][0], piece);
    if (i) {
      out.id = `${b.id}:part${i}`;
      out.rangeOwner = b.id;
      if (!main) out.roof = undefined;
      out.setbackCrown = false;
      out.designSlice = undefined;
      if (out.flatRoof) out.flatRoof = { ...out.flatRoof, box: false };
      if (top - b.minHeightM < PLAIN_PIECE_M) { out.bare = true; out.extras = false; }
    }
    if (b.specGlass && i !== glassHome) out.specGlass = undefined;
    if (!placed || !(b.shop || b.shopfront || b.retailFront)) return out;
    const mine = units.filter((_, k) => unitHome[k] === i);
    if (front !== i && b.retailFront) {
      // The pand's own front is on another piece; a second business here takes this one.
      const first = mine[0];
      out.retailFront = first ? { ...b.retailFront, template: first.template, at: [...mid(first.s)] as [number, number], word: first.word, logo: first.logo, chain: undefined, board: undefined, paint: undefined, units: mine } : undefined;
    } else if (b.retailFront?.units) out.retailFront = { ...b.retailFront, units: mine };
    if (chain !== i) out.chain = undefined;
    if (signature !== i) out.signature = undefined;
    if (b.shopRun) out.shopRun = { ...b.shopRun, anchors: b.shopRun.anchors.filter((_, k) => anchorHome[k] === i) };
    if (!out.retailFront && !out.chain && !out.signature && !out.shopRun?.anchors.length) {
      const quiet = b.shopRun?.quiet;
      out.shop = false; out.shopfront = false; out.shopRun = undefined;
      out.groundHex = quiet?.groundHex;
      if (quiet?.accentHex) out.accentHex = quiet.accentHex;
      if (out.layers && quiet?.ground !== undefined) out.layers = { ...out.layers, ground: quiet.ground };
    }
    return out;
  });
}
