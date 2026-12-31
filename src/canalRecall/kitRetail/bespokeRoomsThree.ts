/**
 * Browser adapter for bespoke rooms (bespokeRooms.ts, `?bespokeRooms=0` off): called from signature-landmarks-source.js
 * `_dress` on a street chunk before the city look styles it. For each bespoke pand's ground shop glass it drops the
 * glass triangles, cuts the wall behind them to the glass's outline, and adds the furnished room and the glass's
 * reflections as `paint`-slot meshes (one per colour, `<hex>_paint_room` like the baked rooms, with pand ranges so the
 * per-pand ground lift moves them with their house). The kit dress that runs after it finds the dropped glass degenerate
 * and leaves it alone. Returns a report; changes nothing when no pand of the chunk has a record.
 */
import { positionsOf } from '../rendererShared/fastBounds.ts';
import { shopFacings, type PandRange } from './kitDress.ts';
import {
  BESPOKE_ROOM, bakedRoomBehind, bespokeRoomOf, dropTriangles, cutWallTriangle, facadeColourToLocal, facadeTri, glassStreaks, leafShare, logoBackings,
  placeRoom, planBespokeOpenings, roomFront, roomParts, wallCutCandidate, type BespokeOpening, type BespokeRoomPart, type BespokeRoomShop, type FacadeTri, type LocalTri, type V3,
} from './bespokeRooms.ts';

export type BespokeFurnish = (shop: BespokeRoomShop, s0: number, s1: number, y0: number, y1: number, seed: string, part?: BespokeRoomPart) => LocalTri[];

export interface BespokeRoomsReport { pands: number; openings: number; skipped: { pand: string; why: string }[]; wallTris: number; glassTris: number; roomTris: number }

/** A mesh's positions in the scene root's frame (metres), as kitDressThree.ts reads them; `root`'s matrices are up to date. */
function flat(mesh: any, root: any): Float32Array {
  const attr = mesh.geometry.getAttribute('position');
  const m = mesh.matrixWorld.clone().premultiply(root.matrixWorld.clone().invert()), e = m.elements;
  const out = new Float32Array(attr.count * 3), p = positionsOf(attr);
  for (let i = 0; i < attr.count; i++) {
    const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
    out[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
    out[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    out[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
  }
  return out;
}

type Prim = { mesh: any; pos: Float32Array; index: ArrayLike<number> | null; ranges: PandRange[]; surface: string; slot: string };
const corner = (p: Prim, t: number, k: number) => (p.index ? p.index[t * 3 + k] : t * 3 + k);
const at = (p: Prim, v: number): V3 => [p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2]];

/**
 * Drop some triangles of a primitive without moving its house: indexed, every vertex stays owned (bespokeRooms.ts
 * dropTriangles), so the per-pand ground lift measures what it measured with the flag off; unindexed (never measured),
 * the triangles collapse to their first corner.
 */
function dropTris(THREE: any, prim: Prim, drop: ReadonlySet<number>): void {
  if (!drop.size) return;
  const g = prim.mesh.geometry, idx = g.getIndex();
  if (idx) {
    const next = dropTriangles(idx.array, prim.ranges, drop), count = g.getAttribute('position').count;
    const Index = idx.array instanceof Uint16Array && count <= 65535 ? Uint16Array : Uint32Array;
    g.setIndex(new THREE.BufferAttribute(new Index(next.index), 1));
    g.userData = { ...g.userData, pandRanges: next.ranges };
    return;
  }
  const pos = g.getAttribute('position');
  for (const t of drop) for (const k of [1, 2]) pos.setXYZ(t * 3 + k, pos.getX(t * 3), pos.getY(t * 3), pos.getZ(t * 3));
  pos.needsUpdate = true;
}

/**
 * The cut triangles' pieces as a sibling mesh (same parent, transform and material; attributes interpolated as floats),
 * lifted with its pands and never measured (liftOnly), the triangles themselves dropped from the primitive.
 */
function cutPrim(THREE: any, prim: Prim, cuts: Map<number, V3[][]>): number {
  const g = prim.mesh.geometry, count = prim.index ? prim.index.length / 3 : g.getAttribute('position').count / 3;
  const names = Object.keys(g.attributes), attrs = names.map(n => g.getAttribute(n)), out = attrs.map(() => [] as number[]);
  const pandOf = new Int32Array(count).fill(-1);
  for (const [p, f, c] of prim.ranges) for (let t = f; t < f + c; t++) pandOf[t] = p;
  const get = ['getX', 'getY', 'getZ', 'getW'];
  const ranges: [number, number, number][] = [];
  let tri = 0;
  for (const t of [...cuts.keys()].sort((a, b) => a - b)) {
    const vs = [corner(prim, t, 0), corner(prim, t, 1), corner(prim, t, 2)], n0 = tri;
    for (const w of cuts.get(t)!) {
      attrs.forEach((a, ai) => {
        for (let k = 0; k < 3; k++) for (let c = 0; c < a.itemSize; c++) out[ai].push(w[k][0] * a[get[c]](vs[0]) + w[k][1] * a[get[c]](vs[1]) + w[k][2] * a[get[c]](vs[2]));
      });
      tri++;
    }
    const p = pandOf[t], last = ranges[ranges.length - 1];
    if (p < 0 || tri === n0) continue;
    if (last && last[0] === p && last[1] + last[2] === n0) last[2] += tri - n0; else ranges.push([p, n0, tri - n0]);
  }
  dropTris(THREE, prim, new Set(cuts.keys()));
  if (!tri) return 0;
  const ng = new THREE.BufferGeometry();
  attrs.forEach((a, ai) => ng.setAttribute(names[ai], new THREE.BufferAttribute(new Float32Array(out[ai]), a.itemSize, false)));
  ng.setIndex(Array.from({ length: tri * 3 }, (_, i) => i));
  ng.userData = { pandRanges: ranges, liftOnly: true };
  const m = prim.mesh, piece = new THREE.Mesh(ng, m.material);
  piece.name = `${m.name || 'wall'} bespoke cut`;
  piece.position.copy(m.position); piece.quaternion.copy(m.quaternion); piece.scale.copy(m.scale);
  piece.castShadow = m.castShadow; piece.receiveShadow = m.receiveShadow; piece.renderOrder = m.renderOrder;
  (m.parent ?? m).add(piece);
  return tri;
}

/** World-box uvs in metres (scripts/canalhouse-recipes/export-glb.ts metreBoxUvs), as the baked rooms carry. */
function boxUvs(pos: Float32Array | Float64Array): Float32Array {
  const uv = new Float32Array(pos.length / 3 * 2);
  for (let i = 0, o = 0; i < pos.length; i += 9) {
    const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2], vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2];
    const nx = Math.abs(uy * vz - uz * vy), ny = Math.abs(uz * vx - ux * vz), nz = Math.abs(ux * vy - uy * vx);
    const flat = ny >= nx && ny >= nz, u = !flat && nx >= nz ? 2 : 0, v = flat ? 2 : 1;
    for (let k = i; k < i + 9; k += 3) { uv[o++] = pos[k + u]; uv[o++] = pos[k + v]; }
  }
  return uv;
}

export async function dressBespokeRooms(THREE: any, scene: any, chunkPands: readonly { buildingId?: string }[], furnish: BespokeFurnish | null | undefined, pace?: (since: number) => Promise<void>): Promise<BespokeRoomsReport> {
  const report: BespokeRoomsReport = { pands: 0, openings: 0, skipped: [], wallTris: 0, glassTris: 0, roomTris: 0 };
  if (!furnish) return report;
  const shops = new Map<number, BespokeRoomShop>();
  chunkPands.forEach((p, i) => { const s = bespokeRoomOf(p?.buildingId); if (s) shops.set(i, s); });
  if (!shops.size) return report;
  // The frame is handed back whenever the work since the last time took BESPOKE_ROOM.sliceMs. Nothing of the chunk changes
  // before every room is ready.
  let since = performance.now();
  const breathe = async () => { if (pace && performance.now() - since > BESPOKE_ROOM.sliceMs) { await pace(since); since = performance.now(); } };
  const prims: Prim[] = [], meshes: any[] = [];
  scene.updateMatrixWorld(true);
  scene.traverse((o: any) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const ranges = o.geometry?.userData?.pandRanges as PandRange[] | undefined;
    if (!ranges?.length || !ranges.some(r => shops.has(r[0]))) return;
    meshes.push(o);
  });
  for (const o of meshes) {
    const ud = o.material?.userData ?? {};
    prims.push({ mesh: o, pos: flat(o, scene), index: o.geometry.getIndex()?.array ?? null, ranges: o.geometry.userData.pandRanges, surface: String(ud.canalhouseSurface ?? ''), slot: String(ud.materialSlot ?? '') });
    await breathe();
  }
  const glass = prims.filter(p => p.slot === 'glass'), shop = prims.filter(p => p.surface === 'shop');
  if (!glass.length) return report;
  const facings = shopFacings(shop.map(p => ({ positions: p.pos, index: p.index, ranges: p.ranges })));
  // Each bespoke pand's centre (mean of its triangles' corners, x/z): the side the house stands on.
  const centres = new Map<number, [number, number, number]>();
  for (const p of prims) for (const [pand, first, n] of p.ranges) {
    if (!shops.has(pand)) continue;
    let c = centres.get(pand);
    if (!c) centres.set(pand, c = [0, 0, 0]);
    for (let t = first; t < first + n; t++) for (let k = 0; k < 3; k++) {
      const v = p.index ? p.index[t * 3 + k] : t * 3 + k;
      c[0] += p.pos[v * 3]; c[1] += p.pos[v * 3 + 2]; c[2]++;
    }
  }
  const centre = (pand: number) => { const c = centres.get(pand); return c?.[2] ? [c[0] / c[2], c[1] / c[2]] as const : null; };
  await breathe();
  const all = planBespokeOpenings(glass.map(p => ({ positions: p.pos, index: p.index, ranges: p.ranges })), p => shops.has(p), facings, centre);
  await breathe();
  // Every triangle of a pand in the opening's frame, per primitive kind.
  const trisOf = (o: BespokeOpening, kinds: (p: Prim) => boolean) => {
    const out: { prim: Prim; t: number; f: FacadeTri }[] = [];
    for (const p of prims) {
      if (!kinds(p)) continue;
      for (const [pand, first, n] of p.ranges) {
        if (pand !== o.pand) continue;
        for (let t = first; t < first + n; t++) out.push({ prim: p, t, f: facadeTri(o, at(p, corner(p, t, 0)), at(p, corner(p, t, 1)), at(p, corner(p, t, 2))) });
      }
    }
    return out;
  };
  const panelKind = (p: Prim) => !['glass', 'wall', 'sign', 'roof', 'shopRoom'].includes(p.surface) && p.slot !== 'glass' && p.slot !== 'signLogo';
  const openings: { o: BespokeOpening; walls: { prim: Prim; t: number; f: FacadeTri }[]; backings: [number, number, number, number][] }[] = [];
  for (const o of all) {
    const id = String(chunkPands[o.pand]?.buildingId ?? o.pand);
    if (o.s1 - o.s0 < 0.5 || o.y1 - o.y0 < 0.5 || !o.outline.length) { report.skipped.push({ pand: id, why: 'opening under 0.5 m' }); continue; }
    if (bakedRoomBehind(o, trisOf(o, p => p.surface === 'shopRoom').map(x => x.f))) { report.skipped.push({ pand: id, why: 'baked display room behind' }); continue; }
    const leaf = leafShare(o, trisOf(o, panelKind).map(x => x.f));
    if (leaf > BESPOKE_ROOM.leafShare) { report.skipped.push({ pand: id, why: `opaque panel behind ${Math.round(leaf * 100)} % of the glass (a door leaf)` }); continue; }
    const walls = trisOf(o, p => p.surface === 'wall').filter(x => wallCutCandidate(o, x.f));
    const backings = logoBackings(o, trisOf(o, p => p.surface === 'sign' || p.slot === 'signLogo').map(x => x.f));
    openings.push({ o, walls, backings });
    await breathe();
  }
  if (!openings.length) return report;
  // The rooms and the glass's reflections, per colour, grouped by pand.
  const byHex = new Map<string, Map<number, { pos: number[]; nrm: number[] }>>();
  const put = (pand: number, placed: Map<string, { pos: number[]; nrm: number[] }>) => {
    for (const [hex, e] of placed) {
      let m = byHex.get(hex);
      if (!m) byHex.set(hex, m = new Map());
      const q = m.get(pand);
      if (q) { q.pos.push(...e.pos); q.nrm.push(...e.nrm); } else m.set(pand, { pos: [...e.pos], nrm: [...e.nrm] });
    }
  };
  const done = new Set<number>();
  for (const { o, walls, backings } of openings) {
    const shopRec = shops.get(o.pand)!, id = String(chunkPands[o.pand]?.buildingId ?? o.pand).split('.').pop();
    const seed = `${id}:${Math.round(o.s0 * 10)}:${Math.round(o.y0 * 10)}`;
    const tFront = roomFront(o, walls.map(w => w.f));
    for (const r of roomParts(o.s0, o.s1)) {
      put(o.pand, placeRoom(o, tFront, furnish(shopRec, r.s0, r.s1, o.y0, o.y1, seed, r.part.index || r.part.openRight ? r.part : undefined)));
      await breathe();
    }
    const glassHex = String(glass[o.glass].mesh.material?.userData?.tint ?? '#2a3a42');
    put(o.pand, placeRoom(o, 0, facadeColourToLocal(glassStreaks(o, seed, glassHex, backings))));
    report.openings++; done.add(o.pand);
  }
  await breathe();
  // Only now change the chunk: every room is ready.
  // Cut the walls: per primitive, every candidate triangle less every outline of its pand's openings.
  const cutsBy = new Map<Prim, Map<number, V3[][]>>();
  for (const { o, walls } of openings) for (const w of walls) {
    let m = cutsBy.get(w.prim);
    if (!m) cutsBy.set(w.prim, m = new Map());
    if (m.has(w.t)) continue;
    const mine = openings.filter(x => x.o.pand === o.pand && x.o.facade.nx * o.facade.nx + x.o.facade.nz * o.facade.nz > 0.98).map(x => x.o);
    const pieces = cutWallTriangle([at(w.prim, corner(w.prim, w.t, 0)), at(w.prim, corner(w.prim, w.t, 1)), at(w.prim, corner(w.prim, w.t, 2))], mine);
    if (pieces) m.set(w.t, pieces);
    await breathe();
  }
  for (const [prim, cuts] of cutsBy) if (cuts.size) { cutPrim(THREE, prim, cuts); report.wallTris += cuts.size; await breathe(); }
  // Drop the glass (the kit dress then finds no run there).
  const glassDrop = new Map<Prim, Set<number>>();
  for (const { o } of openings) {
    const p = glass[o.glass];
    let d = glassDrop.get(p);
    if (!d) glassDrop.set(p, d = new Set());
    for (const t of o.tris) d.add(t);
    report.glassTris += o.tris.length;
  }
  for (const [p, d] of glassDrop) dropTris(THREE, p, d);
  report.pands = done.size;
  for (const [hex, m] of [...byHex.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const pands = [...m.entries()].sort(([a], [b]) => a - b), ranges: [number, number, number][] = [];
    const n = pands.reduce((sum, [, e]) => sum + e.pos.length, 0), pos = new Float64Array(n), nrm = new Float32Array(n), index = n / 3 > 65535 ? new Uint32Array(n / 3) : new Uint16Array(n / 3);
    let end = 0;
    for (const [pand, e] of pands) { ranges.push([pand, end / 9, e.pos.length / 9]); pos.set(e.pos, end); nrm.set(e.nrm, end); end += e.pos.length; }
    for (let i = 0; i < index.length; i++) index[i] = i;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(boxUvs(pos), 2));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    // liftOnly: the per-pand ground lift moves these with their house but never measures the relief under a room floor.
    g.userData = { pandRanges: ranges, liftOnly: true };
    const material = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.9 });
    material.name = `${hex.slice(1)}_paint_room`;
    material.userData = { canalhouseSurface: 'shopRoom', materialSlot: 'paint', tint: hex, bespokeRoom: true };
    const mesh = new THREE.Mesh(g, material);
    mesh.name = `bespoke-room ${hex}`;
    scene.add(mesh);
    report.roomTris += pos.length / 9;
    await breathe();
  }
  return report;
}
