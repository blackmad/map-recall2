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
import type {PropTri, V3} from '../shopProps/kit.ts';
import {SHOP_ROOM, shopRoomArchetype, shopRoomLook, shopRoomTris, variantOf} from './shopRoomTris.ts';
import {splitTriangle} from './returnGrid.ts';
export {SHOP_ROOM, separateRoomFaces, shopRoomArchetype, shopRoomLook, shopRoomTris, snapColour} from './shopRoomTris.ts';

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
  /** Wall triangles standing inside a room's volume, dropped (roomPiersOn). */
  piersDropped?: number;
  /** Wall triangles cut (pieces dropped) behind the panes. */
  wallCut: number;
  triangles: number;
}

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
  let cut = 0, piers = 0;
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
      // Lane hooft-room-piers (David 2026-12-22, Emporio Armani: "what's with the brick inside the store?"): a wall
      // triangle that does not face the street but stands wholly inside the room's volume (a jamb or return of the
      // house's own ground-floor openings behind the shop's glass) is dropped: it drew brick pillars in the room.
      // `?roomPiers=0` (ROOM_PIERS=0) keeps them.
      const across = roomPiersOn() && cz / cl < 0.9 && tri.every(v => v[0] >= rect.x0 + PIER_EDGE_M && v[0] <= rect.x1 - PIER_EDGE_M)
        && Math.min(...tri.map(v => v[2])) < tolM && Math.max(...tri.map(v => v[2])) > -depthM + PIER_EDGE_M
        && Math.max(...ys) > rect.y0 + 1e-6 && Math.min(...ys) < rect.y1 - 1e-6;
      if (across) {
        const [inner, outside] = splitTriangle(tri, v => v[2], {s0: -depthM + PIER_EDGE_M, s1: tolM, y0: rect.y0, y1: rect.y1});
        if (inner.length) { touched = true; cut++; piers++; for (const piece of outside) push(piece); continue; }
      }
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
  lastPiers = piers;
  return cut;
}
/** Wall triangles inside a room's volume dropped by the last cutFrontWall (for the report). */
let lastPiers = 0;
/** A jamb this close to the room's side or back is the room's own boundary, not a pier inside it (m). */
export const PIER_EDGE_M = 0.05;
/** `?roomPiers=0` / ROOM_PIERS=0: keep the wall pieces inside a baked room (before 2026-12-22). */
export function roomPiersOn(): boolean {
  const g = globalThis as { __canalRecallRoomPiers?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRoomPiers === 'boolean') return g.__canalRecallRoomPiers;
  return !/[?&]roomPiers=0\b/.test(g.location?.search ?? '') && g.process?.env?.ROOM_PIERS !== '0';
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
    if (lastPiers) report.piersDropped = (report.piersDropped ?? 0) + lastPiers;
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
