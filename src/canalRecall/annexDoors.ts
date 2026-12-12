/**
 * Street annex doors (lane shops-ride-review-20261211; gardenSheds.ts streetAnnexParent). The facade atlas has no cell
 * that holds a door alone (its door cells carry a window beside the door) and no garage door, so an annex dressed with
 * the parent's door cell drew a house window on every berging and garage (annex sheet s0, s2, s4, postwar-row). The
 * annex now keeps plain wall cells and draws its doors as geometry on its one street wall (the mesher's `oneDoor` wall):
 *   - `door`: one leaf with its frame (a storage annex, an entrance porch: Theodorus Dobbestraat's yellow doors);
 *   - `garage`: one sectional door per bay of GARAGE.bayM (a garage or a row of them).
 * No BAG use or OSM building tag reaches the tiles (garages carry no verblijfsobject; the extracts hold no OSM
 * building=garage), so the kind is read from the footprint: a garage's door wall is GARAGE.minBayM-maxBayM per door,
 * a car's length deep, and low. Pure: the mesher passes the wall frame and gets coloured triangles.
 */
export const GARAGE = { bayM: 2.75, minBayM: 2.3, maxBayM: 3.4, minDepthM: 5.5, maxEavesM: 3.0 } as const;
export const DOOR = { widthM: 0.95, heightM: 2.15, frameM: 0.07, headroomM: 0.3, outM: 0.02 } as const;
export type AnnexDoorKind = 'door' | 'garage';

/** How many garage doors a door wall of `wallM` takes when the annex reads as garages, else 0. */
export function garageBays(wallM: number): number {
  const n = Math.max(1, Math.round(wallM / GARAGE.bayM)), per = wallM / n;
  return per >= GARAGE.minBayM && per <= GARAGE.maxBayM ? n : 0;
}
/** A garage when its door wall splits into garage bays, it is a car's length deep and it is low; else a door alone. */
export function annexDoorKind(wallM: number, depthM: number, eavesM: number): AnnexDoorKind {
  return garageBays(wallM) > 0 && depthM >= GARAGE.minDepthM && eavesM <= GARAGE.maxEavesM ? 'garage' : 'door';
}

/** Leaf colours of annex doors: painted timber in the postwar estates' colours, picked per pand. */
export const DOOR_HEXES: readonly string[] = ['#d7b23c', '#3d4a3f', '#5b3b2c', '#2f3a48', '#7c2e28', '#e6e2d6'];
/** Garage doors: white and anthracite sectional doors, picked per pand. */
export const GARAGE_HEXES: readonly string[] = ['#e4e3de', '#3c4044', '#d8d6cf'];
const FRAME_HEX = '#ece8de', SEAM_HEX = '#8e9092', SEAM_DARK_HEX = '#26292c';

const hash = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
};

export type AnnexWall = { x0: number; y0: number; x1: number; y1: number; nx: number; ny: number; len: number };
export type AnnexTri = { p: [number, number, number][]; hex: string; n: [number, number, number] };

/**
 * The door geometry on `wall` (chunk-local metres, outward normal), its foot at `base` and the wall's top at `top`.
 * `id` picks the colour. An empty list when the wall is too short or too low for a door.
 */
export function annexDoorTris(id: string, kind: AnnexDoorKind, wall: AnnexWall, base: number, top: number): AnnexTri[] {
  const out: AnnexTri[] = [];
  const ux = (wall.x1 - wall.x0) / wall.len, uy = (wall.y1 - wall.y0) / wall.len, n: [number, number, number] = [wall.nx, wall.ny, 0];
  const quad = (s0: number, s1: number, z0: number, z1: number, off: number, hex: string) => {
    const at = (s: number, z: number): [number, number, number] => [wall.x0 + ux * s + wall.nx * off, wall.y0 + uy * s + wall.ny * off, z];
    const a = at(s0, z0), b = at(s1, z0), c = at(s1, z1), d = at(s0, z1);
    out.push({ p: [a, b, c], hex, n }, { p: [a, c, d], hex, n });
  };
  const room = top - base - DOOR.headroomM;
  if (kind === 'garage') {
    const bays = garageBays(wall.len);
    if (!bays || room < 1.8) return out;
    const hex = GARAGE_HEXES[Math.floor(hash(`${id}:garage`) * GARAGE_HEXES.length)], seam = hex === '#3c4044' ? SEAM_DARK_HEX : SEAM_HEX;
    const per = wall.len / bays, w = Math.min(2.5, per - 0.35), h = Math.min(2.15, room);
    for (let k = 0; k < bays; k++) {
      const mid = per * (k + 0.5), s0 = mid - w / 2, s1 = mid + w / 2;
      quad(s0, s1, base, base + h, DOOR.outM, hex);
      // Sectional panels: four seams across the door.
      for (let j = 1; j <= 3; j++) { const z = base + (h * j) / 4; quad(s0, s1, z - 0.012, z + 0.012, DOOR.outM + 0.004, seam); }
    }
    return out;
  }
  if (wall.len < DOOR.widthM + 2 * DOOR.frameM + 0.3 || room < 1.9) return out;
  const hex = DOOR_HEXES[Math.floor(hash(`${id}:door`) * DOOR_HEXES.length)];
  const h = Math.min(DOOR.heightM, room), mid = wall.len / 2, w = DOOR.widthM, f = DOOR.frameM;
  quad(mid - w / 2 - f, mid + w / 2 + f, base, base + h + f, DOOR.outM, FRAME_HEX);
  quad(mid - w / 2, mid + w / 2, base, base + h, DOOR.outM + 0.006, hex);
  return out;
}

/** How deep a footprint runs behind `wall` (metres): the farthest ring vertex behind its line. */
export function depthBehind(wall: AnnexWall, ring: readonly (readonly [number, number])[]): number {
  let d = 0;
  for (const [x, y] of ring) d = Math.max(d, (wall.x0 - x) * wall.nx + (wall.y0 - y) * wall.ny);
  return d;
}
