// Lane F (depth round 2026-12-11): the four wall-mesh faults, each a unit test and its feedback pand pinned by id.
//   node --import tsx scripts/check-wall-mesh-defects.ts   (run by test:three-buildings)
import './world/useBrowserMath.ts';
import assert from 'node:assert/strict';
import { footSkirts, FOOT_SKIRT_M } from '../src/canalRecall/wallFootSkirt.ts';
import { headBandM, eavesBandM, CROWN_DROP_M, HEAD_CLEAR_M } from '../src/canalRecall/eavesClearance.ts';
import { sharedWallCuts } from '../src/canalRecall/coplanarSurfaces.ts';
import { wallMeshDefects, type FootprintEdge } from '../src/canalRecall/wallMeshDefects.ts';
import { drapeRange } from '../src/canalRecall/ownGround/placement.ts';
import { windowlessFacet, FACET_PIER_M } from '../src/canalRecall/bentFrontFacets.ts';
import { PreviewSession } from './house-preview/preview.ts';
import { shellStreets, shellProfiles } from './world/shellBake.ts';
import { buildFeatureChunk, asPolygons, meshBuildingFor, ORIGIN } from '../src/canalRecall/threeBuildingFeatures.ts';
import { BuildingContextIndex } from '../src/canalRecall/buildingContextIndex.ts';
import { layoutProbe, windowlessProbe, type Chunk } from '../src/canalRecall/threeBuildingMesh.ts';

const REPO_ROOT = new URL('../', import.meta.url).pathname;
type Feature = Parameters<typeof meshBuildingFor>[0];
const boxOf = (f: Feature): [number, number, number, number] => { const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of asPolygons(f.geometry).flat(2)) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
const session = new PreviewSession('photo');
async function pand(id: string, mode: 'walls' | 'extras' = 'walls'): Promise<{ f: Feature; ch: Chunk; start: number; count: number; footprint: FootprintEdge[] }> {
  const rows = await session.rows(session.tileOf(id)), styled = rows.map(r => r.styled as Feature);
  const f = styled.find(g => String(g.properties.id).endsWith(id));
  assert.ok(f, `${id} is in its tile`);
  const context = new BuildingContextIndex(styled, boxOf).neighbors([f], g => g.properties.id === f.properties.id);
  const ch = buildFeatureChunk([f] as never, 'photo', mode, shellStreets(REPO_ROOT, [f] as never), shellProfiles(REPO_ROOT), context as never) as unknown as Chunk;
  const range = ch.ranges.find(r => String(r.id).endsWith(id)) ?? { start: 0, count: ch.vertexCount };
  const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180);
  const footprint = asPolygons(f.geometry).flatMap(poly => poly.flatMap(ring => ring.slice(0, -1).map(([lng, lat], i) => ({ x0: (lng - ORIGIN.lng) * kx, y0: (lat - ORIGIN.lat) * 110_540, x1: (ring[i + 1][0] - ORIGIN.lng) * kx, y1: (ring[i + 1][1] - ORIGIN.lat) * 110_540 }))));
  return { f, ch, start: range.start, count: range.count, footprint };
}

// --- 1. Slant (feedback 787e77e4): the own ground's drape must not bend a textured piece's uv ---------------------
{
  const q = { e: 'edge', along0: 0, along1: 2, kind: 'ground', layer: 9, u0: 0, u1: 1, v0: 0, v1: 1, z0: 0, z1: 3, tint: [200, 150, 100, 255] as [number, number, number, number] };
  const r = footSkirts([q, { ...q, along0: 2, along1: 5, u0: 1, u1: 2.5 }, { ...q, z0: 3, z1: 6 }], 7);
  const pieces = r.filter(p => p.kind !== 'foot-skirt'), skirts = r.filter(p => p.kind === 'foot-skirt');
  assert.equal(pieces.length, 3, 'every piece stays');
  assert.equal(skirts.length, 1, 'the two abutting feet share one skirt');
  assert.deepEqual([skirts[0].along0, skirts[0].along1, skirts[0].z0, skirts[0].z1, skirts[0].layer, skirts[0].u0, skirts[0].v1], [0, 5, 0, FOOT_SKIRT_M, 7, 0.5, 0.5], 'one flat skirt under the feet');
  assert.ok(Math.abs(pieces[0].z0 - FOOT_SKIRT_M) < 1e-12 && Math.abs(pieces[0].v0! - FOOT_SKIRT_M / 3) < 1e-12, 'the piece keeps its uv map from the cut up');
  assert.equal(pieces[2].z0, 3, 'an upper piece is untouched');
  assert.ok(skirts[0].tint[0] < 90 && skirts[0].tint[3] === 255, 'the skirt is the dark plinth');
}
// The pinned pands, draped onto a slope (0.4 m fall across 10 m) the way the page stands them: no uv kink left.
for (const id of ['0363100012157681', '0363100012237230', '0363100012237254']) {
  const { ch, start, count } = await pand(id);
  let x0 = Infinity; for (let v = start; v < start + count; v++) x0 = Math.min(x0, ch.positions[v * 3]);
  const draped = drapeRange(ch.positions, start, count, 0, 0, (x: number) => -0.2 - 0.04 * (x - x0));
  assert.ok(draped > 0, `${id}: feet draped`);
  const { kinks } = wallMeshDefects(ch, start, start + count);
  const low = kinks.filter(k => k.at[2] < 3);
  assert.deepEqual(low.map(k => `${k.cm.toFixed(1)} cm at z ${k.at[2].toFixed(2)}`), [], `${id}: no uv kink at the draped foot (feedback 787e77e4)`);
}

// --- 2. Gap in wall (feedback 374b9ece): a near-coplanar wall reached over a slanted jog is not cut -----------------
{
  // Edge a runs along y = 0 to x = 6; a 0.11 m jog slants out to (5.96, -0.10); edge c runs on at y = -0.10, in front. c projects
  // 4 cm back over a's end, but the stretch between them is open air.
  const b = { id: 'jog', heightM: 10, minHeightM: 0 } as never;
  const face = (x0: number, y0: number, x1: number, y1: number) => { const len = Math.hypot(x1 - x0, y1 - y0); return { x0, y0, x1, y1, len, nx: (y1 - y0) / len, ny: -(x1 - x0) / len }; };
  const a = face(0, 0, 6, 0), j = face(6, 0, 5.96, -0.1), c = face(5.96, -0.1, 12, -0.1);
  // a and c face -y (the normal is the edge direction turned clockwise); c stands 0.1 m in front of a.
  const cuts = sharedWallCuts([{ b, edges: [a, j, c] }] as never);
  assert.ok(!(cuts.get(a as never)?.length), 'the wall behind a slanted jog keeps its end (374b9ece)');
  // Without the jog joining them the near-coplanar rule still cuts (two buildings' fronts 0.1 m apart overlapping).
  const far = face(5, -0.1, 12, -0.1);
  const cut2 = sharedWallCuts([{ b, edges: [a] }, { b: { id: 'other', heightM: 10, minHeightM: 0 } as never, edges: [far] }] as never);
  assert.ok((cut2.get(a as never)?.length ?? 0) > 0, 'an overlapping near-coplanar front still cuts the wall behind it');
}
{
  const { ch, start, count, footprint } = await pand('0363100012237230');
  const { endGaps } = wallMeshDefects(ch, start, start + count, footprint);
  assert.deepEqual(endGaps.map(g => `${g.mm.toFixed(1)} mm`), [], '0363100012237230: every drawn wall reaches its footprint vertex (374b9ece)');
}

// --- 4. Top-storey heads under the eaves and the crown -----------------------------------------------------------
{
  assert.equal(headBandM(0, false, 0.84, 9, 3), 0, 'no eaves, no crown: the grid is untouched');
  const band = headBandM(0, true, 0.84, 9.6, 3), storeyM = (9.6 - band) / 3;
  assert.ok(Math.abs(band + (1 - 0.84) * storeyM - (CROWN_DROP_M + HEAD_CLEAR_M)) < 1e-9, 'the band plus the wall over the head clears the crown');
  assert.equal(eavesBandM([{ p: [[0, -0.3, 9.6], [10, -0.3, 9.6], [10, 2, 11]] }], [{ x0: 0, y0: 0, x1: 10, y1: 0, len: 10, nx: 0, ny: -1 }], 10), 0.40000000000000036, 'an eave 0.3 m out, 0.4 m below the top');
}
for (const [id, drop] of [['0363100012160800', 0.67], ['0363100012149625', 0.52]] as const) {
  // Eerste Helmersstraat 174 (Mr Gyoza) and Jan Pieter Heijestraat 190 (Abyssinia): the cornice brackets and the console
  // cornice hang 0.67 and 0.52 m below the wall top; the top heads were 4 to 6 cm under it.
  const runs: Array<{ storeys: number; groundM: number; storeyM: number; base: number; street: boolean }> = [];
  layoutProbe.sink = (_i, r) => runs.push(r as never);
  const { f } = await pand(id);
  layoutProbe.sink = undefined;
  const b = meshBuildingFor(f, 'photo')!, head = b.openings!.upper.head;
  for (const r of runs.filter(r => r.street && r.storeys)) {
    assert.equal(r.storeys, 3, `${id}: three upper storeys still`);
    const headZ = r.base + r.groundM + r.storeys * r.storeyM - r.storeyM * (1 - head);
    assert.ok(headZ <= b.heightM - drop - HEAD_CLEAR_M + 1e-6, `${id}: top heads ${headZ.toFixed(2)} m clear the crown at ${(b.heightM - drop).toFixed(2)} m`);
  }
}
// --- 3. Horizontal line (feedback 4bc14dee, 0363100012237254): no pale stone course 0.7 m up a school ground cell ------
{
  const { createCanvas } = await import('@napi-rs/canvas');
  const g = globalThis as { document?: unknown }, had = g.document;
  g.document = { createElement: () => createCanvas(1, 1) };
  try {
    const { bayTextures, GROUND_PX, BAY_PX } = await import('../src/canalRecall/bayTextures.ts');
    const { BAY_ENTRIES, bayVariant } = await import('../src/canalRecall/bayLook.ts');
    const brick = createCanvas(64, 64), bc = brick.getContext('2d'); bc.fillStyle = '#8a5a40'; bc.fillRect(0, 0, 64, 64);
    const cells = BAY_ENTRIES.filter(e => e.archetype === 'school' && (e.kind === 'ground' || e.kind === 'groundDoor'));
    assert.ok(cells.length > 0, 'school ground cells exist');
    for (const e of cells) {
      const { colour } = bayTextures(bayVariant(e), brick as never, 'photo');
      const d = (colour as unknown as ReturnType<typeof createCanvas>).getContext('2d').getImageData(0, 0, BAY_PX, GROUND_PX).data;
      const row = (y: number) => { let sum = 0; for (let x = 0; x < BAY_PX; x++) { const i = (y * BAY_PX + x) * 4; sum += d[i] + d[i + 1] + d[i + 2]; } return sum / BAY_PX / 3; };
      // The old course: 8 px of #c9c1ae from GROUND_PX - 70 (row mean 189 against 91 to 133 for the wall around it).
      assert.ok(row(GROUND_PX - 66) - row(GROUND_PX - 80) < 20, `school ${e.kind} ${e.style}: no pale row at 0.7 m (4bc14dee)`);
    }
  } finally { g.document = had; }
}
// --- 5. A window on a facet too narrow to hold it (pose c19-lennep-note, a 0.7 m chamfer) ------------------------------
{
  const row = { axes: [0.5], width: 0.45, sill: 0.2, head: 0.84 }, bay = 2.4, need = 0.45 * bay + 2 * FACET_PIER_M;
  assert.equal(windowlessFacet(0.9, 0.7, bay, row), true, 'a 0.7 m facet across the window draws plain wall');
  assert.equal(windowlessFacet(0, 0.5, bay, row), false, 'a facet that takes in only pier keeps its cell');
  assert.equal(windowlessFacet(0.6, need + 0.01, bay, row), false, 'a facet wide enough for the window and its piers keeps it');
  assert.equal(windowlessFacet(0.9, 0.7, bay, { ...row, axes: [] }), false, 'no windows in the row, nothing to drop');
}
console.log('wall mesh defect checks: passed');
