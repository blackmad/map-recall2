/**
 * The baked shop room's pieces that need no three.js (lane 2d-m split them out of shopRooms.ts so the browser can build
 * the same room at load time, kitRetail/bespokeRooms.ts): the archetype a ground floor's category picks, the room's
 * look, its triangles in the shop-props frame (x along the front, y out of the wall so the room is y < 0, z up) with the
 * glass's two street reflections, and the coplanar separation. shopRooms.ts re-exports them; behaviour unchanged.
 */
import {archetypeFor, interiorTris, roomThemeFor} from '../shopProps/archetypes/index.ts';
import {ROOM, roomTris, type RoomLook} from '../shopProps/interiors.ts';
import type {PropTri, V3} from '../shopProps/kit.ts';
import {glassTone, ROOM_3D_PROP_PULL, ROOM_3D_PULL} from '../retailFront.ts';
import {glareStreaks} from '../glassGlare.ts';

export const SHOP_ROOM = {
  /** Room depth behind the glass (the near rooms' ROOM.depthM). */
  depthM: ROOM.depthM,
  /** Street-facing wall triangles from this far in front of the facade plane back to the room's back are cut where a room opens. */
  planeTolM: 0.03,
  /** A pane narrower or lower than this keeps its glass (a fanlight, a transom light). */
  minPaneM: 0.6,
  /** The lit display colour's share in the room's walls (the photo's measured warm light; the lamps take it whole). */
  displayShare: 0.3,
  /** Room colours are snapped to this RGB step so a chunk's room materials stay few (one primitive per colour). */
  colourStep: 12,
  /** Coplanar faces of different colours stand this far apart (the chunk audit fails under 3 cm). */
  separateM: 0.032,
  /** The room's shell reaches this far past the pane under the shop frame (trim 8 cm). */
  tuckM: 0.05,
};

/** The room archetype for a ground floor read from the strip (shopProps/archetypes/theme.ts names). */
export function shopRoomArchetype(input: {category?: string | null; use?: string | null; name?: string | null}): string {
  const c = (input.category ?? '').toLowerCase(), use = (input.use ?? '').toLowerCase();
  if (use === 'vacant' || c === 'shop=vacant') return 'vacant';
  const v = c.replace(/^(shop|amenity|craft|office)=/, '');
  if (['jewelry', 'jewellery', 'watches'].includes(v)) return 'jeweller';
  if (v === 'shoes') return 'shoes';
  if (v === 'optician') return 'optician';
  if (['cosmetics', 'perfumery', 'beauty'].includes(v)) return 'cosmetics';
  if (['restaurant', 'pub', 'bar', 'cafe'].includes(v)) return archetypeFor(v === 'cafe' ? 'coffeeBar' : 'restaurant', slug(input.name));
  if (v === 'baby_goods') return 'toys';
  if (v === 'gift') return 'souvenir';
  if (v === 'bag' || v === 'leather' || v === 'fashion_accessories') return 'luggage';
  return 'boutique';
}

const slug = (s?: string | null) => (s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const hexOf = (n: number): string => '#' + n.toString(16).padStart(6, '0');
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
function mix(a: string, b: string, k: number): string {
  const x = rgb(a), y = rgb(b);
  return '#' + x.map((v, i) => Math.round(v * (1 - k) + y[i] * k).toString(16).padStart(2, '0')).join('');
}
/** Snap a colour to SHOP_ROOM.colourStep per channel. */
export function snapColour(hex: string, step = SHOP_ROOM.colourStep): string {
  return '#' + rgb(hex).map(v => Math.min(255, Math.round(v / step) * step).toString(16).padStart(2, '0')).join('');
}

/** The room's look: the archetype's theme, its walls lit toward the measured display colour. */
export function shopRoomLook(arch: string, variant: number, display?: string | null): RoomLook {
  const theme = roomThemeFor(arch === 'vacant' ? 'boutique' : arch, variant);
  const wall = hexOf(theme.wall), lamp = hexOf(theme.light);
  const lit = display && /^#[0-9a-f]{6}$/i.test(display) ? display.toLowerCase() : null;
  if (arch === 'vacant') return {wall: '#d8d4cc', floor: '#6c6862', ceiling: '#d0ccc4', lamp: '#e8e4dc'};
  return {wall: lit ? mix(wall, lit, SHOP_ROOM.displayShare) : wall, floor: hexOf(theme.floor), ceiling: wall, lamp: lit ?? lamp, accent: hexOf(theme.wainscot)};
}

/**
 * The room's triangles in the shop-props frame over [c0, c1] x [floor, ceil], toned as the near rooms are seen through
 * glass (walls ROOM_3D_PULL, props ROOM_3D_PROP_PULL), plus the glass's two street reflections at `glassY` (`streaks`
 * false: none; a caller whose glass is not a rectangle clips its own, kitRetail/bespokeRooms.ts glassStreaks).
 */
export function shopRoomTris(arch: string, c0: number, c1: number, floor: number, ceil: number, seed: string, look: RoomLook, glassY: number, depthM: number = SHOP_ROOM.depthM, name?: string | null, streaks = true): PropTri[] {
  const out: PropTri[] = [];
  // A room holds a few dozen colours over a thousand triangles: each is toned once.
  const toned = new Map<string, string>();
  const tone = (t: PropTri, pull: number): PropTri => {
    const key = t.lit ? t.hex : `${t.hex}${pull}`;
    let hex = toned.get(key);
    if (!hex) toned.set(key, hex = snapColour(t.lit ? t.hex : glassTone(t.hex, pull)));
    return {...t, hex};
  };
  for (const t of roomTris('florist', c0, c1, floor, ceil, `${seed}:room`, depthM, look)) out.push(tone(t, ROOM_3D_PULL));
  if (arch !== 'vacant') {
    const v = variantOf(seed), hw = (c1 - c0) / 2, mid = (c0 + c1) / 2, k = depthM / ROOM.depthM;
    const props = interiorTris(arch, hw, 0, ceil - floor, {id: slug(name), name: name ?? undefined}, v);
    // Every prop behind the glass plane and inside the room (near rooms: ROOM_PROP_BACK_M).
    let front = -Infinity;
    for (const t of props) for (const q of t.p) front = Math.max(front, q[1] * k);
    const dy = front > -0.08 ? -0.08 - front : 0;
    for (const t of props) {
      const p = t.p.map(q => [mid + q[0], q[1] * k + dy, floor + q[2]] as V3) as [V3, V3, V3];
      // Props wider than the window are cut off by the room's side walls: drop what stands outside it.
      if (p.some(q => q[0] < c0 - 0.01 || q[0] > c1 + 0.01 || q[2] > ceil + 0.01 || q[1] < -depthM - 0.01)) continue;
      out.push(tone({...t, p}, ROOM_3D_PROP_PULL));
    }
  }
  // The glass: two slanted pale streaks leaning right (retailFront.ts roomGlazing, without the bead the shop frame draws);
  // with `?softGlare` (default) a thin glint at the top of the pane (glassGlare.ts).
  if (streaks) {
    const n: V3 = [0, 1, 0];
    for (const g of glareStreaks(c0, c1, floor, ceil, hash01(`${seed}:streak`))) {
      const [A, B, C, D] = g.quad.map(q => [q[0], glassY, q[1]] as V3);
      out.push({p: [A, B, C], n, hex: g.hex}, {p: [A, C, D], n, hex: g.hex});
    }
  }
  return separateRoomFaces(out);
}

/**
 * Separate coplanar faces of different colours (a rug on the floor, a wainscot on the back wall, a shelf's back against
 * it): the later one stands SHOP_ROOM.separateM in front of the earlier along its normal, so nothing z-fights from the
 * street and the chunk audit's coplanar checks (under 3 cm) stay clean. The room's shell comes first and never moves.
 */
export function separateRoomFaces(tris: readonly PropTri[], gapM = SHOP_ROOM.separateM): PropTri[] {
  // The faces so far by how far their plane stands from the origin, `gapM` a bin: only the bins beside a face can hold one
  // that close to it. Asking every face so far made a furnished room of 1,000 triangles take 40 ms (2026-12-27). Colours
  // are numbers and each face makes its boxes and normal once: this runs between the frames of a ride.
  const placed = new Map<number, PlacedFace[]>(), colours = new Map<string, number>(), near = gapM - 1e-4;
  const out: PropTri[] = [];
  for (const t0 of tris) {
    let t = t0, colour = colours.get(t.hex);
    if (colour === undefined) colours.set(t.hex, colour = colours.size);
    const [a, b, c] = t.p, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const face = placeFace(t, nx, ny, nz, colour, out.length);
    for (let pass = 0; pass < 4; pass++) {
      // The first one placed, whichever bin it is in.
      let hit: PlacedFace | undefined;
      for (let bin = Math.floor(face.d / gapM) - 1, last = bin + 2; bin <= last; bin++) for (const q of placed.get(bin) ?? []) {
        if (hit && q.i > hit.i) break;
        if (q.colour === colour || !(Math.abs(q.d - face.d) < near) || !(q.nx * nx + q.ny * ny + q.nz * nz > 0.995)) continue;
        if (!(face.x1 > q.x0 - gapM && face.x0 < q.x1 + gapM && face.y1 > q.y0 - gapM && face.y0 < q.y1 + gapM && face.z1 > q.z0 - gapM && face.z0 < q.z1 + gapM)) continue;
        if (facesOverlap(t.p, q.t.p, nx, ny, nz)) { hit = q; break; }
      }
      if (!hit) break;
      const shift = hit.d + gapM - face.d;
      t = {...t, p: t.p.map(q => [q[0] + nx * shift, q[1] + ny * shift, q[2] + nz * shift]) as [V3, V3, V3]};
      Object.assign(face, placeFace(t, nx, ny, nz, colour, out.length));
    }
    const bin = Math.floor(face.d / gapM), here = placed.get(bin);
    if (here) here.push(face); else placed.set(bin, [face]);
    out.push(t);
  }
  return out;
}

/** A face where it stands: its plane (normal and distance), its box, its colour and its place in the list. */
type PlacedFace = {t: PropTri; nx: number; ny: number; nz: number; d: number; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; colour: number; i: number};
function placeFace(t: PropTri, nx: number, ny: number, nz: number, colour: number, i: number): PlacedFace {
  const [a, b, c] = t.p;
  return {
    t, nx, ny, nz, d: nx * a[0] + ny * a[1] + nz * a[2], colour, i,
    x0: Math.min(a[0], b[0], c[0]), x1: Math.max(a[0], b[0], c[0]), y0: Math.min(a[1], b[1], c[1]), y1: Math.max(a[1], b[1], c[1]), z0: Math.min(a[2], b[2], c[2]), z1: Math.max(a[2], b[2], c[2]),
  };
}

/** 2D overlap of two triangles in the plane of the normal (separating axis over both triangles' edges). */
function facesOverlap(a: readonly V3[], b: readonly V3[], nx: number, ny: number, nz: number): boolean {
  const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), k = ax > ay ? (ax > az ? 0 : 2) : (ay > az ? 1 : 2);
  const u = k === 0 ? 1 : 0, v = k === 2 ? 1 : 2;
  for (let e = 0; e < 6; e++) {
    const T = e < 3 ? a : b, p = T[e % 3], q = T[(e + 1) % 3], x = -(q[v] - p[v]), y = q[u] - p[u];
    const a0 = a[0][u] * x + a[0][v] * y, a1 = a[1][u] * x + a[1][v] * y, a2 = a[2][u] * x + a[2][v] * y;
    const b0 = b[0][u] * x + b[0][v] * y, b1 = b[1][u] * x + b[1][v] * y, b2 = b[2][u] * x + b[2][v] * y;
    if (Math.max(a0, a1, a2) <= Math.min(b0, b1, b2) + 1e-4 || Math.max(b0, b1, b2) <= Math.min(a0, a1, a2) + 1e-4) return false;
  }
  return true;
}

function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}
export const variantOf = (seed: string) => Math.floor(hash01(`${seed}:room3d`) * 4);

