/**
 * Windows, doors and shop fronts read off a street photo on the walls a block face leaves plain (citywide blank-wall pass, 2026-12-22).
 *
 * A face models its street front; returnGrid.ts paints the side returns it can prove. What is left stood as bare brick: corner facets, set-back
 * wings, rounded corners, sides whose street test fails. `scripts/block-face/faces/<face>/wall-windows.json` states those walls with the panorama
 * (the same format as the landmarks' `<id>-wall-windows.json`, landmarks/wallOpenings.ts); colours are `#rrggbb` or the face's own trim and glass.
 *
 * Geometry per opening, light enough for the front's triangle budget: a frame ring sloping from the wall to a pane PANE_M in front of it, bars
 * BAR_M in front of the pane. Nothing lies within 3 cm of a parallel face (the GLB audit's z-fight bands), as rear.ts. No file: nothing runs.
 */
import * as T from 'three';
import { lngLatToRd, NSGI_ALIGNMENT_M } from '../facade/rdNew.ts';
import { seatOpenings, type WallRow, type WindowWall } from '../landmarks/wallOpenings.ts';

export const PANE_M = 0.05, BAR_M = 0.09, FRAME_M = 0.09, REACH_M = 1.5;
type P2 = [number, number];
/** The recipe material slot of each surface (the exporter of the large recipes reads it; a block face goes by surface). */
const SLOT: Record<string, string> = { trim: 'frame', glass: 'glass', door: 'door' };

/** The opening's outline, anticlockwise from the bottom left, grown by `by` (a door's foot stays on the pavement). */
export function outline(row: Pick<WallRow, 'kind' | 'w' | 'h' | 'sill'>, by = 0): P2[] {
  const { w, h, kind = 'window' } = row, a = w / 2 + by, foot = row.sill < 0.2 ? 0 : -by;
  if (kind === 'round') return Array.from({ length: 12 }, (_, i) => { const t = -Math.PI / 2 + i * Math.PI / 6; return [Math.cos(t) * a, h / 2 + Math.sin(t) * a] as P2; });
  if (kind === 'arch') return [[-a, foot], [a, foot], ...Array.from({ length: 7 }, (_, i) => { const t = i * Math.PI / 6; return [Math.cos(t) * a, h - w / 2 + Math.sin(t) * a] as P2; })];
  return [[-a, foot], [a, foot], [a, h + by], [-a, h + by]];
}

/** Triangles of one opening in its own frame (x along, y up from the sill, z out of the wall). */
export function openingTriangles(row: WallRow): { frame: number[]; pane: number[] } {
  const frame: number[] = [], pane: number[] = [], kind = row.kind ?? 'window', outer = outline(row, FRAME_M), inner = outline(row), n = inner.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [a, b, c, d] = [outer[i], outer[j], inner[j], inner[i]];
    if (Math.abs(a[1] - d[1]) + Math.abs(b[1] - c[1]) > 1e-6 || Math.abs(a[1] - b[1]) > 1e-6) frame.push(a[0], a[1], 0, b[0], b[1], 0, c[0], c[1], PANE_M, a[0], a[1], 0, c[0], c[1], PANE_M, d[0], d[1], PANE_M);
    if (i > 0 && i < n - 1) pane.push(inner[0][0], inner[0][1], PANE_M, inner[i][0], inner[i][1], PANE_M, inner[i + 1][0], inner[i + 1][1], PANE_M);
  }
  const bar = (x0: number, x1: number, y0: number, y1: number) => frame.push(x0, y0, BAR_M, x1, y0, BAR_M, x1, y1, BAR_M, x0, y0, BAR_M, x1, y1, BAR_M, x0, y1, BAR_M);
  if (kind !== 'door' && kind !== 'round' && kind !== 'board') {
    const lights = Math.max(1, Math.round(row.w / (kind === 'shop' ? 2.2 : 1.3))), top = kind === 'arch' ? row.h - row.w / 2 : row.h;
    for (let i = 1; i < lights; i++) { const x = -row.w / 2 + row.w * i / lights; bar(x - 0.04, x + 0.04, 0, top); }
    if (kind !== 'band' && row.h > 1.3) { const y = row.h * (kind === 'shop' ? 0.78 : 0.66); bar(-row.w / 2, row.w / 2, y - 0.04, y + 0.04); }
  }
  return { frame, pane };
}

export interface PhotoOpeningReport { pandId: string; placed: number; triangles: number; /** Openings that met this pand's wall but could not stand there, by reason. */ refused?: Record<string, number> }

/** Adds the stated openings that stand on this pand's own walls (group frame: x east, z south of `anchorRD`, y up). */
export function addPhotoOpenings(group: T.Group, pandId: string, anchorRD: readonly number[], walls: readonly WindowWall[], colours: { trim: string; glass: string }): PhotoOpeningReport {
  group.updateMatrixWorld(true);
  const flat: number[] = [], kinds: string[] = [], q = new T.Vector3();
  group.traverse(o => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material)) return;
    const g = o.geometry as T.BufferGeometry, pos = g.getAttribute('position'), idx = g.index, count = idx ? idx.count : pos.count;
    const kind = o.userData.surface === 'wall' && !(o.material.userData?.windowGrid) ? 'wall' : 'glass'; // anything drawn on a wall already counts as an opening
    for (let i = 0; i < count; i++) { q.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(o.matrixWorld); flat.push(q.x, q.y, q.z); if (i % 3 === 0) kinds.push(kind); }
  });
  const tris = Float32Array.from(flat), out = new Map<string, { pos: number[]; colour: string; surface: string; name: string }>();
  const add = (local: number[], m: T.Matrix4, flip: boolean, colour: string, surface: string, name: string) => {
    if (!local.length) return;
    const key = `${colour}|${surface}`, b = out.get(key) ?? { pos: [], colour, surface, name }; out.set(key, b);
    for (let i = 0; i < local.length; i += 9) for (const j of flip ? [0, 6, 3] : [0, 3, 6]) { q.set(local[i + j], local[i + j + 1], local[i + j + 2]).applyMatrix4(m); b.pos.push(q.x, q.y, q.z); }
  };
  let placed = 0;
  const refused: Record<string, number> = {};
  for (const wall of walls) {
    const rd = lngLatToRd(wall.at as [number, number]), x = rd.x - NSGI_ALIGNMENT_M.east - anchorRD[0], z = anchorRD[1] - (rd.y - NSGI_ALIGNMENT_M.north);
    const { seats, skipped } = seatOpenings([{ ...wall, at: [0, 0] }], tris, kinds, { toLocal: (e, s) => [e, s], anchor: [0, 0], k: 1, c: [x, 0, z], outM: REACH_M, inM: REACH_M, unevenM: 0.02 });
    for (const [why, n] of Object.entries(skipped)) if (why !== 'over an edge') refused[why] = (refused[why] ?? 0) + n; // over an edge: another pand's wall
    for (const s of seats) {
      const row = wall.rows[s.row], { frame, pane } = openingTriangles(row), leaf = row.kind === 'door' || row.kind === 'board';
      add(frame, s.matrix, s.flip, wall.frame ?? colours.trim, 'trim', 'shell/photo-frame');
      add(pane, s.matrix, s.flip, row.fill ?? wall.pane ?? (leaf ? '#2b3230' : colours.glass), leaf ? (row.kind === 'door' ? 'door' : 'trim') : 'glass', `shell/photo-${leaf ? row.kind : 'glass'}`);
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
  return { pandId, placed, triangles, ...(Object.keys(refused).length ? { refused } : {}) };
}
