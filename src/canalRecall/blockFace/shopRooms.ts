/**
 * Baked shop rooms (lane pch-20261217; feedback 39a05e65 "we should have custom interiors", 3bf229b3, 64515296, 12e1715a:
 * P.C. Hooftstraat's Cartier, Dolce & Gabbana and Isabel Marant windows read as a flat beige panel or a flat blurry
 * texture). A block face's custom shopfronts stay baked in their chunk, so the room behind each display window is baked
 * there too: the window's pane (a measured lit tint, `shopfront.display`, drawn opaque because the chunk has no blending)
 * gives way to a 3D room of the shop's archetype (the gallery's rooms, shopProps/archetypes, the same source the retail
 * layer's near rooms draw), its open face closed by the shop frame, with the two slanted street reflections the near
 * rooms carry (retailFront.ts roomGlazing). The wall behind the pane is cut where the room opens.
 *
 * Only a face that asks for it (`continuity.shopRooms`) draws rooms: every other face compiles byte-identical. The kit
 * tenant dress (kitRetail/kitDress.ts) dresses ground glass at load time; with the display panes gone it finds only the
 * door lights, so a dressed chunk no longer draws a parallax room over a 3D one.
 *
 * Frames: the facade group of a front (`elevation/<id>`): x along the front (viewer's right), y up, z out of the wall;
 * a room is drawn in the shop-props frame (x along, y out of the wall, z up; shopProps/kit.ts) and mapped (x, y, z) -> (x, z, y),
 * each triangle rewound to its stated normal.
 */
import * as T from 'three';
import {archetypeFor, interiorTris, roomThemeFor} from '../shopProps/archetypes/index.ts';
import {ROOM, roomTris, type RoomLook} from '../shopProps/interiors.ts';
import type {PropTri, V3} from '../shopProps/kit.ts';
import {glassTone, ROOM_3D_PROP_PULL, ROOM_3D_PULL, ROOM_GLASS} from '../retailFront.ts';
import {splitTriangle} from './returnGrid.ts';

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

/** Shop pane meshes a room replaces: the display glass of the shop zone (`opening/shop-<n>/pane`), never a door's. */
export const SHOP_PANE = /^opening\/shop-(\d+)\/pane$/;

export interface ShopRoomInput {
  /** OSM-style category of the ground floor (`shop=clothes`, `shop=jewelry`, `amenity=restaurant`, ...), or the use. */
  category?: string | null;
  use?: string | null;
  /** The business, for the archetype's own signature props (a chain id). */
  name?: string | null;
  /** The shopfront's measured lit display colour (`shopfront.display`). */
  display?: string | null;
  seed: string;
  pandId: string;
}

export interface ShopRoomReport {
  pandId: string;
  archetype: string;
  rooms: {pane: string; widthM: number; heightM: number; triangles: number}[];
  /** Wall triangles cut (pieces dropped) behind the panes. */
  wallCut: number;
  triangles: number;
}

/** The room archetype for a ground floor read from the strip (shopProps/archetypes/theme.ts names). */
export function shopRoomArchetype(input: Pick<ShopRoomInput, 'category' | 'use' | 'name'>): string {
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
 * glass (walls ROOM_3D_PULL, props ROOM_3D_PROP_PULL), plus the glass's two street reflections at `glassY`.
 */
export function shopRoomTris(arch: string, c0: number, c1: number, floor: number, ceil: number, seed: string, look: RoomLook, glassY: number, depthM = SHOP_ROOM.depthM, name?: string | null): PropTri[] {
  const out: PropTri[] = [];
  const tone = (t: PropTri, pull: number): PropTri => ({...t, hex: snapColour(t.lit ? t.hex : glassTone(t.hex, pull))});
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
  // The glass: two slanted pale streaks leaning right (retailFront.ts roomGlazing, without the bead the shop frame draws).
  const w = c1 - c0, h = ceil - floor, lean = Math.min(h * ROOM_GLASS.lean, w * 0.35), w1 = Math.max(0.05, w * 0.075), w2 = Math.max(0.025, w * 0.03), gap = Math.max(0.04, w * 0.05);
  const room = w - lean - w1 - gap - w2;
  if (room > 0.02) {
    const s = c0 + room * (0.15 + 0.7 * hash01(`${seed}:streak`)), n: V3 = [0, 1, 0];
    const quad = (a: number, wd: number, hex: string) => {
      const A: V3 = [a, glassY, floor], B: V3 = [a + wd, glassY, floor], C: V3 = [a + wd + lean, glassY, ceil], D: V3 = [a + lean, glassY, ceil];
      out.push({p: [A, B, C], n, hex}, {p: [A, C, D], n, hex});
    };
    quad(s, w1, ROOM_GLASS.streakHex);
    quad(s + w1 + gap, w2, ROOM_GLASS.streak2Hex);
  }
  return separateRoomFaces(out);
}

/**
 * Separate coplanar faces of different colours (a rug on the floor, a wainscot on the back wall, a shelf's back against
 * it): the later one stands SHOP_ROOM.separateM in front of the earlier along its normal, so nothing z-fights from the
 * street and the chunk audit's coplanar checks (under 3 cm) stay clean. The room's shell comes first and never moves.
 */
export function separateRoomFaces(tris: readonly PropTri[], gapM = SHOP_ROOM.separateM): PropTri[] {
  type Placed = {t: PropTri; n: V3; d: number; min: V3; max: V3};
  const placed: Placed[] = [];
  const unitN = (t: PropTri): V3 => { const [a, b, c] = t.p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };
  const box = (p: readonly V3[]) => ({min: [0, 1, 2].map(k => Math.min(...p.map(q => q[k]))) as V3, max: [0, 1, 2].map(k => Math.max(...p.map(q => q[k]))) as V3});
  // 2D overlap of two triangles in the plane of normal n (separating axis over both triangles' edges).
  const overlap = (a: readonly V3[], b: readonly V3[], n: V3): boolean => {
    const k = Math.abs(n[0]) > Math.abs(n[1]) ? (Math.abs(n[0]) > Math.abs(n[2]) ? 0 : 2) : (Math.abs(n[1]) > Math.abs(n[2]) ? 1 : 2);
    const P = (q: V3): [number, number] => k === 0 ? [q[1], q[2]] : k === 1 ? [q[0], q[2]] : [q[0], q[1]];
    const A = a.map(P), B = b.map(P);
    for (const T of [A, B]) for (let i = 0; i < 3; i++) {
      const e = [T[(i + 1) % 3][0] - T[i][0], T[(i + 1) % 3][1] - T[i][1]], ax = [-e[1], e[0]];
      const pa = A.map(q => q[0] * ax[0] + q[1] * ax[1]), pb = B.map(q => q[0] * ax[0] + q[1] * ax[1]);
      if (Math.max(...pa) <= Math.min(...pb) + 1e-4 || Math.max(...pb) <= Math.min(...pa) + 1e-4) return false;
    }
    return true;
  };
  const out: PropTri[] = [];
  for (const t0 of tris) {
    let t = t0;
    const n = unitN(t);
    for (let pass = 0; pass < 4; pass++) {
      const d = n[0] * t.p[0][0] + n[1] * t.p[0][1] + n[2] * t.p[0][2], b = box(t.p);
      const hit = placed.find(q => q.t.hex !== t.hex && q.n[0] * n[0] + q.n[1] * n[1] + q.n[2] * n[2] > 0.995 && Math.abs(q.d - d) < gapM - 1e-4
        && [0, 1, 2].every(k => b.max[k] > q.min[k] - gapM && b.min[k] < q.max[k] + gapM) && overlap(t.p, q.t.p, n));
      if (!hit) break;
      const shift = hit.d + gapM - d;
      t = {...t, p: t.p.map(q => [q[0] + n[0] * shift, q[1] + n[1] * shift, q[2] + n[2] * shift]) as [V3, V3, V3]};
    }
    const d = n[0] * t.p[0][0] + n[1] * t.p[0][1] + n[2] * t.p[0][2];
    placed.push({t, n, d, ...box(t.p)});
    out.push(t);
  }
  return out;
}

function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
}
const variantOf = (seed: string) => Math.floor(hash01(`${seed}:room3d`) * 4);

/** Shop-props frame (x along, y out, z up) to facade-local (x along, y up, z out), each triangle wound to its normal. */
function toFacade(tris: readonly PropTri[]): Map<string, {pos: number[]; nrm: number[]}> {
  const byHex = new Map<string, {pos: number[]; nrm: number[]}>();
  for (const t of tris) {
    let [a, b, c] = t.p.map(q => [q[0], q[2], q[1]] as V3);
    const n: V3 = [t.n[0], t.n[2], t.n[1]];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const cx = u[1] * v[2] - u[2] * v[1], cy = u[2] * v[0] - u[0] * v[2], cz = u[0] * v[1] - u[1] * v[0];
    if (Math.hypot(cx, cy, cz) < 1e-9) continue;
    if (cx * n[0] + cy * n[1] + cz * n[2] < 0) [b, c] = [c, b];
    const bucket = byHex.get(t.hex) ?? {pos: [], nrm: []};
    byHex.set(t.hex, bucket);
    for (const q of [a, b, c]) { bucket.pos.push(...q); bucket.nrm.push(...n); }
  }
  return byHex;
}

/**
 * Cut the wall behind `rect` (facade-local x0..x1, y0..y1) out of every street-facing `wall` mesh between the front plane
 * of `facade` and the room's back (the shell's front often stands a few cm behind the facade plane after a front snap, and
 * interior closures, a roof step's wall, stand inside the room's volume).
 * Returns the number of triangles that lost a piece.
 */
export function cutFrontWall(group: T.Object3D, facade: T.Object3D, rect: {x0: number; x1: number; y0: number; y1: number}, depthM = SHOP_ROOM.depthM, tolM = SHOP_ROOM.planeTolM): number {
  group.updateMatrixWorld(true);
  const toFacade = facade.matrixWorld.clone().invert();
  const meshes: T.Mesh[] = [];
  group.traverse(o => { if (o instanceof T.Mesh && o.userData.surface === 'wall' && !Array.isArray(o.material)) meshes.push(o); });
  let cut = 0;
  const q = new T.Vector3();
  for (const m of meshes) {
    const g0 = m.geometry as T.BufferGeometry, g = g0.index ? g0.toNonIndexed() : g0, pos = g.getAttribute('position'), nrm = g.getAttribute('normal');
    const toLocal = new T.Matrix4().multiplyMatrices(toFacade, m.matrixWorld), back = toLocal.clone().invert();
    const keepPos: number[] = [], keepNrm: number[] = [];
    // The cut's pieces go after the untouched triangles, largest first: a wall plane is clustered from its first triangles
    // (the geometry audit's clusterWalls), and a quantized sliver first set a front's plane 2 degrees off (hooft-67-99: a
    // dormer 13 m up read 0.19 m2 outside its wall).
    const pieces: {piece: V3[]; n: number[]; area: number}[] = [];
    let touched = false;
    for (let t = 0; t + 2 < pos.count; t += 3) {
      const tri = [0, 1, 2].map(j => { q.fromBufferAttribute(pos, t + j).applyMatrix4(toLocal); return [q.x, q.y, q.z] as V3; });
      const nn = nrm ? [0, 1, 2].map(j => [nrm.getX(t + j), nrm.getY(t + j), nrm.getZ(t + j)]) : null;
      const u = [tri[1][0] - tri[0][0], tri[1][1] - tri[0][1], tri[1][2] - tri[0][2]], w = [tri[2][0] - tri[0][0], tri[2][1] - tri[0][1], tri[2][2] - tri[0][2]];
      const cx = u[1] * w[2] - u[2] * w[1], cy = u[2] * w[0] - u[0] * w[2], cz = u[0] * w[1] - u[1] * w[0], cl = Math.hypot(cx, cy, cz) || 1;
      const xs = tri.map(v => v[0]), ys = tri.map(v => v[1]);
      const on = cz / cl >= 0.9 && tri.every(v => v[2] <= tolM && v[2] >= -depthM)
        && Math.max(...xs) > rect.x0 + 1e-6 && Math.min(...xs) < rect.x1 - 1e-6 && Math.max(...ys) > rect.y0 + 1e-6 && Math.min(...ys) < rect.y1 - 1e-6;
      const push = (piece: V3[]) => {
        const a = [piece[1][0] - piece[0][0], piece[1][1] - piece[0][1]], b = [piece[2][0] - piece[0][0], piece[2][1] - piece[0][1]];
        pieces.push({piece, n: nn ? nn[0] : [0, 0, 1], area: Math.abs(a[0] * b[1] - a[1] * b[0]) / 2});
      };
      if (!on) { tri.forEach((v, j) => { q.set(v[0], v[1], v[2]).applyMatrix4(back); keepPos.push(q.x, q.y, q.z); const n0 = nn ? nn[j] : [0, 0, 1]; keepNrm.push(n0[0], n0[1], n0[2]); }); continue; }
      touched = true; cut++;
      const [, outside] = splitTriangle(tri, v => v[0], {s0: rect.x0, s1: rect.x1, y0: rect.y0, y1: rect.y1});
      for (const piece of outside) push(piece);
    }
    if (!touched) continue;
    for (const {piece, n} of pieces.sort((a, b) => b.area - a.area)) for (const v of piece) {
      q.set(v[0], v[1], v[2]).applyMatrix4(back); keepPos.push(q.x, q.y, q.z); keepNrm.push(n[0], n[1], n[2]);
    }
    const ng = new T.BufferGeometry();
    ng.setAttribute('position', new T.Float32BufferAttribute(keepPos, 3));
    ng.setAttribute('normal', new T.Float32BufferAttribute(keepNrm, 3));
    m.geometry = ng;
  }
  return cut;
}

/**
 * Replace each shop display pane of a compiled house with a baked 3D room (see the header). Mutates `group`: the panes
 * are removed, the front wall behind them cut, one `shop/room` mesh per colour added to the pane's facade group.
 */
export function addShopRooms(group: T.Group, input: ShopRoomInput, depthM = SHOP_ROOM.depthM): ShopRoomReport {
  const arch = shopRoomArchetype(input), look = shopRoomLook(arch, variantOf(input.seed), input.display);
  const report: ShopRoomReport = {pandId: input.pandId, archetype: arch, rooms: [], wallCut: 0, triangles: 0};
  const panes: T.Mesh[] = [];
  group.traverse(o => { if (o instanceof T.Mesh && SHOP_PANE.test(o.name) && o.userData.surface === 'glass') panes.push(o); });
  for (const pane of panes) {
    const facade = pane.parent;
    if (!facade) continue;
    pane.geometry.computeBoundingBox();
    const b = pane.geometry.boundingBox!;
    if (!pane.matrix.equals(new T.Matrix4())) b.applyMatrix4(pane.matrix);
    const x0 = b.min.x, x1 = b.max.x, y0 = b.min.y, y1 = b.max.y, glassZ = b.min.z;
    if (x1 - x0 < SHOP_ROOM.minPaneM || y1 - y0 < SHOP_ROOM.minPaneM) continue;
    report.wallCut += cutFrontWall(group, facade, {x0, x1, y0, y1}, depthM);
    facade.remove(pane);
    const name = pane.name.replace(/\/pane$/, '');
    // The room's shell stands SHOP_ROOM.tuckM behind the shop frame on every side (the frame is 8 cm): its side walls are
    // never coplanar with a jamb or a shell jog that ends at the pane's edge.
    const k = SHOP_ROOM.tuckM, tris = shopRoomTris(arch, x0 - k, x1 + k, y0 - k, y1 + k, `${input.seed}:${name}`, look, glassZ, depthM, input.name);
    let count = 0;
    for (const [hex, {pos, nrm}] of [...toFacade(tris).entries()].sort(([a], [b]) => a.localeCompare(b))) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3));
      const m = new T.Mesh(g, new T.MeshStandardMaterial({color: hex, roughness: 0.9}));
      m.name = `${name}/room`;
      m.userData = {component: 'shopRoom', surface: 'shopRoom', pandId: input.pandId};
      facade.add(m);
      count += pos.length / 9;
    }
    report.rooms.push({pane: name, widthM: +(x1 - x0).toFixed(2), heightM: +(y1 - y0).toFixed(2), triangles: count});
    report.triangles += count;
  }
  return report;
}
