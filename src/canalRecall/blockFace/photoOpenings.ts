/**
 * Windows, doors and shop fronts read off a street photo on the walls a block face leaves plain (citywide blank-wall pass, 2026-12-22).
 *
 * A face models its street front; returnGrid.ts paints the side returns it can prove. What is left stood as bare brick: corner facets, set-back
 * wings, rounded corners, sides whose street test fails. `scripts/block-face/faces/<face>/wall-windows.json` states those walls with the panorama
 * (the same format as the landmarks' `<id>-wall-windows.json`, landmarks/wallOpenings.ts); colours are `#rrggbb` or the face's own trim and glass.
 *
 * Geometry per opening, light enough for the front's triangle budget: a frame ring sloping from the wall to a pane PANE_M in front of it, bars
 * BAR_M in front of the pane. Nothing lies within 3 cm of a parallel face (the GLB audit's z-fight bands), as rear.ts. No file: nothing runs.
 *
 * With `cut` (the large recipes) each opening is cut into its wall and stands SET_BACK_M back in it; one the wall cannot be cut for stays on the wall and is counted.
 */
import * as T from 'three';
import { lngLatToRd, NSGI_ALIGNMENT_M } from '../facade/rdNew.ts';
import { cutOpening, type CutFace, type P3 } from '../landmarks/cutOpening.ts';
import { rowPitch, seatOpenings, type WallRow, type WindowWall } from '../landmarks/wallOpenings.ts';

export const PANE_M = 0.05, BAR_M = 0.09, FRAME_M = 0.09, REACH_M = 1.5;
/** How far a cut-in opening moves back (its glass ends 0.12 m behind the wall face; the reveal ends on the frame's outer edge, so nothing is open), and the step of wall left under a door. */
export const SET_BACK_M = 0.17, STEP_M = 0.06;
/** The threshold of a cut-in door: without it the step's back edge is open. */
const SILL_M = 0.05;
type P2 = [number, number];
/** The recipe material slot of each surface (the exporter of the large recipes reads it; a block face goes by surface). */
const SLOT: Record<string, string> = { trim: 'frame', glass: 'glass', door: 'door' };

/** The opening's outline, anticlockwise from the bottom left, grown by `by` (a door's foot stays on the pavement, or on the step left when it is cut in). */
export function outline(row: Pick<WallRow, 'kind' | 'w' | 'h' | 'sill'>, by = 0, step = 0): P2[] {
  const { w, h, kind = 'window' } = row, a = w / 2 + by, foot = row.sill < 0.2 ? step : -by;
  if (kind === 'round') return Array.from({ length: 12 }, (_, i) => { const t = -Math.PI / 2 + i * Math.PI / 6; return [Math.cos(t) * a, h / 2 + Math.sin(t) * a] as P2; });
  if (kind === 'arch') return [[-a, foot], [a, foot], ...Array.from({ length: 7 }, (_, i) => { const t = i * Math.PI / 6; return [Math.cos(t) * a, h - w / 2 + Math.sin(t) * a] as P2; })];
  return [[-a, foot], [a, foot], [a, h + by], [-a, h + by]];
}

/** Triangles of one opening in its own frame (x along, y up from the sill, z out of the wall). */
export function openingTriangles(row: WallRow, frameM = FRAME_M, step = 0): { frame: number[]; pane: number[]; /** Where the bars start in `frame`. */ bars: number } {
  const frame: number[] = [], pane: number[] = [], kind = row.kind ?? 'window', outer = outline(row, frameM, step), inner = outline(row, 0, step && step + SILL_M), n = inner.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [a, b, c, d] = [outer[i], outer[j], inner[j], inner[i]];
    if (Math.abs(a[1] - d[1]) + Math.abs(b[1] - c[1]) > 1e-6 || Math.abs(a[1] - b[1]) > 1e-6) frame.push(a[0], a[1], 0, b[0], b[1], 0, c[0], c[1], PANE_M, a[0], a[1], 0, c[0], c[1], PANE_M, d[0], d[1], PANE_M);
    if (i > 0 && i < n - 1) pane.push(inner[0][0], inner[0][1], PANE_M, inner[i][0], inner[i][1], PANE_M, inner[i + 1][0], inner[i + 1][1], PANE_M);
  }
  const bars = frame.length, bar = (x0: number, x1: number, y0: number, y1: number) => frame.push(x0, y0, BAR_M, x1, y0, BAR_M, x1, y1, BAR_M, x0, y0, BAR_M, x1, y1, BAR_M, x0, y1, BAR_M);
  if (kind !== 'door' && kind !== 'round' && kind !== 'board') {
    const lights = Math.max(1, Math.round(row.w / (kind === 'shop' ? 2.2 : 1.3))), top = kind === 'arch' ? row.h - row.w / 2 : row.h;
    for (let i = 1; i < lights; i++) { const x = -row.w / 2 + row.w * i / lights; bar(x - 0.04, x + 0.04, 0, top); }
    if (kind !== 'band' && row.h > 1.3) { const y = row.h * (kind === 'shop' ? 0.78 : 0.66); bar(-row.w / 2, row.w / 2, y - 0.04, y + 0.04); }
  }
  return { frame, pane, bars };
}

/** A shop opening cut open as a retail void (`shopVoidM`): its mouth at the sill in the group's own frame, `a` and `b` its two ends, `outward` the wall's normal [x, z]. */
export interface PhotoShopVoid { pandId: string; a: [number, number, number]; b: [number, number, number]; outward: [number, number]; heightM: number; depthM: number }
/** How deep a side shop window is cut open for the live shop's room (`shopVoidM`), metres behind the wall face. */
export const SIDE_SHOP_VOID_M = 1.5;
const VOID_LINING = '#1d1b19', MIN_VOID_M = 0.6;
export interface PhotoOpeningReport { pandId: string; placed: number; triangles: number; /** Shop openings cut open for a live shop (`shopVoidM`). */ voids?: PhotoShopVoid[]; /** Openings that met this pand's wall but could not stand there, by reason. */ refused?: Record<string, number>; /** Openings left standing on the wall although `cut` was asked, by reason. */ onWall?: Record<string, number> }

/** Cuts one opening's hole and reveal into the wall meshes (positions only, as largeMeshToGroup makes them); '' when done, else why not (nothing changed). */
function cutInto(walls: T.Mesh[], seat: T.Matrix4, flip: boolean, row: WallRow, frameM: number, setBackM = SET_BACK_M): string {
  const back = seat.clone().invert(), R = Math.max(row.w, row.h) + 1.5, faces: CutFace[] = [], owner: { mesh: number; t: number }[] = [], v = new T.Vector3();
  const flat = walls.map(m => (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry).getAttribute('position').array);
  walls.forEach((m, mesh) => {
    const toSeat = back.clone().multiply(m.matrixWorld), a = flat[mesh];
    for (let t = 0; t < a.length / 9; t++) {
      const tri = [0, 3, 6].map((k): P3 => { v.set(a[t * 9 + k], a[t * 9 + k + 1], a[t * 9 + k + 2]).applyMatrix4(toSeat); return [v.x, v.y, v.z]; });
      if ([0, 1, 2].some(k => tri.every(p => p[k] > R) || tri.every(p => p[k] < -R))) continue;
      if (flip) tri.reverse();
      faces.push({ id: owner.length, tri: tri as CutFace['tri'], opening: m.userData.surface !== 'wall' }); owner.push({ mesh, t });
    }
  });
  const r = cutOpening(faces, outline(row, frameM, STEP_M), -setBackM);
  if (typeof r === 'string') return r;
  const gone = new Map<number, Set<number>>(), more = new Map<number, number[]>();
  const put = (mesh: number, poly: P3[]) => {
    const l = more.get(mesh) ?? [], toMesh = walls[mesh].matrixWorld.clone().invert().multiply(seat), p = flip ? [...poly].reverse() : poly; more.set(mesh, l);
    for (let i = 2; i < p.length; i++) for (const c of [p[0], p[i - 1], p[i]]) { v.set(...c).applyMatrix4(toMesh); l.push(v.x, v.y, v.z); }
  };
  for (const { id, pieces } of r.cut) { const { mesh, t } = owner[id]; gone.set(mesh, (gone.get(mesh) ?? new Set()).add(t)); for (const p of pieces) put(mesh, p); }
  for (const quad of r.reveal) put(owner[r.wall].mesh, quad);
  for (const mesh of new Set([...gone.keys(), ...more.keys()])) {
    const drop = gone.get(mesh), kept: number[] = [];
    for (let t = 0; t < flat[mesh].length / 9; t++) if (!drop?.has(t)) for (let i = 0; i < 9; i++) kept.push(flat[mesh][t * 9 + i]);
    for (const x of more.get(mesh) ?? []) kept.push(x);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(kept, 3)); g.computeVertexNormals(); walls[mesh].geometry = g;
  }
  return '';
}

/**
 * Adds the stated openings that stand on this pand's own walls (group frame: x east, z south of `anchorRD`, y up).
 *
 * `shopVoidM` (block faces, 2027-01-01): a `shop` row is cut open this deep (or 60 %, or MIN_VOID_M, where the house behind is in the way) instead of glazed, with no pane or bars, and
 * returned in `voids` so the face's retail-bays sidecar declares it as an open bay: the live shop furnishes it with a room. A shop
 * opening the wall cannot be cut for keeps its glass.
 */
export function addPhotoOpenings(group: T.Group, pandId: string, anchorRD: readonly number[], walls: readonly WindowWall[], colours: { trim: string; glass: string }, opts: { cut?: boolean; shopVoidM?: number } = {}): PhotoOpeningReport {
  group.updateMatrixWorld(true);
  const meshes: T.Mesh[] = [];
  const flat: number[] = [], kinds: string[] = [], q = new T.Vector3();
  group.traverse(o => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material)) return;
    meshes.push(o);
    const g = o.geometry as T.BufferGeometry, pos = g.getAttribute('position'), idx = g.index, count = idx ? idx.count : pos.count;
    const kind = o.userData.surface === 'wall' && !(o.material.userData?.windowGrid) ? 'wall' : 'glass'; // anything drawn on a wall already counts as an opening
    for (let i = 0; i < count; i++) { q.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(o.matrixWorld); flat.push(q.x, q.y, q.z); if (i % 3 === 0) kinds.push(kind); }
  });
  const tris = Float32Array.from(flat), out = new Map<string, { pos: number[]; colour: string; surface: string; name: string }>();
  const add = (local: number[], m: T.Matrix4, flip: boolean, colour: string, surface: string, name: string) => {
    if (!local.length) return;
    const key = `${colour}|${surface}|${name.startsWith('shell/cut-')}`, b = out.get(key) ?? { pos: [], colour, surface, name }; out.set(key, b);
    for (let i = 0; i < local.length; i += 9) for (const j of flip ? [0, 6, 3] : [0, 3, 6]) { q.set(local[i + j], local[i + j + 1], local[i + j + 2]).applyMatrix4(m); b.pos.push(q.x, q.y, q.z); }
  };
  let placed = 0;
  const refused: Record<string, number> = {}, onWall: Record<string, number> = {}, voids: PhotoShopVoid[] = [], local = group.matrixWorld.clone().invert();
  for (const wall of walls) {
    const rd = lngLatToRd(wall.at as [number, number]), x = rd.x - NSGI_ALIGNMENT_M.east - anchorRD[0], z = anchorRD[1] - (rd.y - NSGI_ALIGNMENT_M.north);
    const { seats, skipped } = seatOpenings([{ ...wall, at: [0, 0] }], tris, kinds, { toLocal: (e, s) => [e, s], anchor: [0, 0], k: 1, c: [x, 0, z], outM: REACH_M, inM: REACH_M, unevenM: 0.02 });
    for (const [why, n] of Object.entries(skipped)) if (why !== 'over an edge') refused[why] = (refused[why] ?? 0) + n; // over an edge: another pand's wall
    for (const s of seats) {
      const row = wall.rows[s.row], leaf = row.kind === 'door' || row.kind === 'board', pitch = rowPitch(row, wall.width);
      const frameM = opts.cut ? Math.max(0.03, Math.min(FRAME_M, (pitch - row.w) / 2 - 0.03)) : FRAME_M; // openings close together share out the wall between them
      // As deep as the house allows: a corner shop's front void or a back wall may stand behind the side wall.
      let voidWhy = 'not a shop void', voidM = 0;
      if (row.kind === 'shop' && opts.shopVoidM && !row.proud) for (const dm of [opts.shopVoidM, Math.round(opts.shopVoidM * 60) / 100, MIN_VOID_M]) { voidWhy = cutInto(meshes, s.matrix, s.flip, row, 0, dm); if (voidWhy === '') { voidM = dm; break; } }
      if (row.kind === 'shop' && opts.shopVoidM && voidWhy !== '') refused[`shop void: ${voidWhy}`] = (refused[`shop void: ${voidWhy}`] ?? 0) + 1;
      if (voidWhy === '') {
        // The void's back, matt dark as a kit retail slot's lining; the live shop draws its room in the mouth.
        const d = -voidM + 0.02, [p0, p1, p2, p3] = outline(row, 0, STEP_M);
        add([p0[0], p0[1], d, p1[0], p1[1], d, p2[0], p2[1], d, p0[0], p0[1], d, p2[0], p2[1], d, p3[0], p3[1], d], s.matrix, s.flip, VOID_LINING, 'trim', 'shell/cut-void');
        const m = local.clone().multiply(s.matrix), at = (x: number): [number, number, number] => { q.set(x, Math.max(0, p0[1]), 0).applyMatrix4(m); return [q.x, q.y, q.z]; };
        const n = new T.Vector3(0, 0, s.flip ? -1 : 1).transformDirection(m), l = Math.hypot(n.x, n.z) || 1;
        voids.push({ pandId, a: at(-row.w / 2), b: at(row.w / 2), outward: [n.x / l, n.z / l], heightM: row.h - Math.max(0, p0[1]), depthM: voidM });
        placed++; continue;
      }
      const why = !opts.cut ? undefined : row.kind === 'board' ? 'board' : row.proud ? 'stated proud' : cutInto(meshes, s.matrix, s.flip, row, frameM);
      if (why) onWall[why] = (onWall[why] ?? 0) + 1;
      const { frame, pane, bars } = openingTriangles(row, frameM, why === '' ? STEP_M : 0);
      if (why === '') for (const part of [frame, pane]) for (let i = 2; i < part.length; i += 3) part[i] -= SET_BACK_M;
      // The ring and pane of a cut-in opening close the wall again, so the open-edge gate counts them (`shell/cut-*`); what only lies on a face is `shell/photo-*`.
      const on = why === '' ? 'cut' : 'photo';
      add(frame.slice(0, bars), s.matrix, s.flip, wall.frame ?? colours.trim, 'trim', `shell/${on}-frame`);
      add(frame.slice(bars), s.matrix, s.flip, wall.frame ?? colours.trim, 'trim', 'shell/photo-frame');
      add(pane, s.matrix, s.flip, row.fill ?? wall.pane ?? (leaf ? '#2b3230' : colours.glass), leaf ? (row.kind === 'door' ? 'door' : 'trim') : 'glass', `shell/${on}-${leaf ? row.kind : 'glass'}`);
      placed++;
    }
  }
  const inv = group.matrixWorld.clone().invert();
  let triangles = 0;
  for (const { pos, colour, surface, name } of out.values()) {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ color: colour, roughness: surface === 'glass' ? 0.2 : 0.8 }));
    mesh.name = name; mesh.userData = { component: 'shell', surface, pandId, materialSlot: SLOT[surface] }; mesh.applyMatrix4(inv); group.add(mesh);
    triangles += pos.length / 9;
  }
  if (voids.length) group.userData.photoShopVoids = [...(group.userData.photoShopVoids ?? []), ...voids];
  return { pandId, placed, triangles, ...(voids.length ? { voids } : {}), ...(Object.keys(refused).length ? { refused } : {}), ...(Object.keys(onWall).length ? { onWall } : {}) };
}
