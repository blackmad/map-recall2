// Lane F (depth round 2026-12-11): the four wall-mesh faults, each a unit test and its feedback pand pinned by id.
//   node --import tsx scripts/check-wall-mesh-defects.ts   (run by test:three-buildings)
import './world/useBrowserMath.ts';
import assert from 'node:assert/strict';
import { headBandM, eavesBandM, extendTopQuads, CROWN_DROP_M, HEAD_CLEAR_M } from '../src/canalRecall/eavesClearance.ts';
import { sharedWallCuts } from '../src/canalRecall/coplanarSurfaces.ts';
import { wallMeshDefects, type FootprintEdge } from '../src/canalRecall/wallMeshDefects.ts';
import { drapeRange } from '../src/canalRecall/ownGround/placement.ts';
import { BAY_LAYER_COUNT } from '../src/canalRecall/bayLook.ts';
import { windowlessFacet, FACET_PIER_M } from '../src/canalRecall/bentFrontFacets.ts';
import { PreviewSession } from './house-preview/preview.ts';
import { shellStreets, shellProfiles } from './world/shellBake.ts';
import { buildFeatureChunk, asPolygons, meshBuildingFor, ORIGIN } from '../src/canalRecall/threeBuildingFeatures.ts';
import { BuildingContextIndex } from '../src/canalRecall/buildingContextIndex.ts';
import { buildChunk, layoutProbe, windowlessProbe, type Chunk, type MeshBuilding } from '../src/canalRecall/threeBuildingMesh.ts';
import { openSeams, type SeamFootprint } from '../src/canalRecall/partySeams.ts';
import { seamFootprints, tileSeams } from './look/open-seam-census.ts';

const REPO_ROOT = new URL('../', import.meta.url).pathname;
type Feature = Parameters<typeof meshBuildingFor>[0];
const boxOf = (f: Feature): [number, number, number, number] => { const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of asPolygons(f.geometry).flat(2)) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
const session = new PreviewSession('photo');
/** Open seams per tile after the party-seams fix (section 6), measured 2026-12-12: 203 and 118 before, 8 and 7 after. */
const OPEN_SEAM_CEILING: ReadonlyArray<[string, number]> = [['8414/5384', 8], ['8413/5384', 7]];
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
  // One wall quad as the mesher writes it (foot, foot, top, top), 3 m tall with v 0..1, on a slope: the left foot drops
  // 0.6 m, the right 0.2 m (relief minus the 0.1 m sink). The feet's v follows (1/3 per metre), so both triangles keep the one affine map.
  const pos = new Float32Array([0, 0, 0, 4, 0, 0, 4, 0, 3, 0, 0, 3]), uv = new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]);
  const n = drapeRange(pos, 0, 4, 0, 0, (x: number) => -0.5 + 0.1 * x, 1, [0, 0], uv);
  assert.equal(n, 2, 'both feet drape');
  for (const v of [0, 1]) assert.ok(Math.abs(uv[v * 2 + 1] - pos[v * 3 + 2] / 3) < 1e-6, `foot ${v}: v ${uv[v * 2 + 1].toFixed(3)} follows z ${pos[v * 3 + 2].toFixed(2)}`);
  assert.deepEqual([uv[5], uv[7]], [1, 1], 'the tops keep their v');
  // Without uvs, as before: positions only.
  const pos2 = new Float32Array([0, 0, 0, 4, 0, 0, 4, 0, 3, 0, 0, 3]);
  drapeRange(pos2, 0, 4, 0, 0, (x: number) => -0.5 + 0.1 * x);
  assert.deepEqual([...pos2], [...pos], 'the uv follow moves no position');
}
// The pinned pands, draped onto a slope (0.4 m fall across 10 m) the way the page stands them: no uv kink left.
for (const id of ['0363100012157681', '0363100012237230', '0363100012237254']) {
  const { ch, start, count } = await pand(id);
  let x0 = Infinity; for (let v = start; v < start + count; v++) x0 = Math.min(x0, ch.positions[v * 3]);
  const draped = drapeRange(ch.positions, start, count, 0, 0, (x: number) => -0.2 - 0.04 * (x - x0), 1, [0, 0], ch.uvs);
  assert.ok(draped > 0, `${id}: feet draped`);
  const { kinks } = wallMeshDefects(ch, start, start + count);
  const low = kinks.filter(k => k.at[2] < 3);
  assert.deepEqual(low.map(k => `${k.cm.toFixed(1)} cm at z ${k.at[2].toFixed(2)}`), [], `${id}: no uv kink at the draped foot (feedback 787e77e4)`);
}

// The shader holds a facade cell's bottom row under v 0 (roofTier.ts cellFootUv): before any drape no wall or extra
// vertex on a cell layer (below the roofs) has v under 0, and the plain repeat brick at the foot is lifted clear of it.
for (const id of ['0363100012157681', '0363100012237254', '0363100012160800']) for (const mode of ['walls', 'extras'] as const) {
  const { ch, start, count } = await pand(id, mode);
  const under: string[] = [];
  for (let v = start; v < start + count; v++) if (ch.layers[v] < BAY_LAYER_COUNT && ch.uvs[v * 2 + 1] < -1e-6) under.push(`layer ${ch.layers[v]} v ${ch.uvs[v * 2 + 1].toFixed(3)}`);
  assert.deepEqual(under.slice(0, 4), [], `${id} ${mode}: no cell-layer vertex under v 0 before the drape`);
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
{
  // The band with no quad: pieces ending at the lowered top go on up in their own uv when the strip stays under the sill.
  const plain = 5, mk = (layer: number, v1: number, a0: number, a1: number) => ({ layer, v0: 0, v1, z0: 3, z1: 12, along0: a0, along1: a1 });
  const qs = [mk(1, 3, 0, 0.5), mk(plain, 3, 0.5, 1)];
  assert.equal(extendTopQuads(qs, 0, 12, 12.3, plain, 0.2), true, 'a 0.3 m band over 3 m storeys (0.1 of a cell) rides on the uv');
  assert.deepEqual(qs.map(q => [q.z1, +q.v1.toFixed(6)]), [[12.3, 3.1], [12.3, 3.1]], 'the pieces reach the top with their own v per metre');
  assert.equal(extendTopQuads([mk(1, 3, 0, 1)], 0, 12, 12.6, plain, 0.2), false, 'a band reaching the sills keeps its quad');
  assert.equal(extendTopQuads([mk(1, 3, 0, 0.5)], 0, 12, 12.3, plain, 0.2), false, 'a top not spanned by its pieces keeps its quad');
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
// --- 6. Open seams between two fronts (lane party-seams 2026-12-12; feedback 12d40e24, 65294b6d) ----------------------
{
  // A BAG edge under 0.1 m has both ends in one decimetre key, so its reverse key is its own: it used to hide as its own
  // party wall and leave a see-through slit where two fronts meet (src/canalRecall/partySeams.test.ts has the cases).
  const origin = { lng: 4.9, lat: 52.37 }, kx = 111_320 * Math.cos(origin.lat * Math.PI / 180);
  const house = (id: string, ring: Array<[number, number]>, heightM: number) => ({ id, polygons: [[[...ring, ring[0]].map(([x, y]) => [origin.lng + x / kx, origin.lat + y / 110_540])]], heightM, minHeightM: 0, style: 'canal', wallHex: '#84503a', plainLayer: 1, bare: true, lid: { hex: '#555555', flatLayer: 2 } }) as unknown as MeshBuilding;
  const fp = (b: MeshBuilding): SeamFootprint => ({ id: b.id, minM: 0, topM: b.heightM, rings: b.polygons[0].map(r => r.map(([lng, lat]) => [(lng - origin.lng) * kx, (lat - origin.lat) * 110_540] as [number, number])) });
  const east = house('east', [[0.265, -10], [6, -10], [6, 0], [0.333, 0], [0.265, 0]], 15.8), west = house('west', [[-5, -10], [0.265, -10], [0.265, 0], [-5, 0]], 11.4);
  const ch = buildChunk([east, west], origin, 'walls', Float32Array.from([-20, 8, 30, 8]));
  assert.deepEqual(openSeams(ch, [east, west].map(fp)).map(s => `${s.id} edge ${s.edge}`), [], 'a 6.8 cm front edge at the seam carries its wall');
}
// The notes' pands, each built alone with its neighbours as context (as a chunk edge would have it): no open seam.
// 0363100012164997 (AH) | 169178 (Mendoza): 164997's 6.8 cm front edge at the seam; 0363100012167922 (the croissant shop,
// Damstraat) | 167910: 167922's two 6.8 cm front jogs.
for (const id of ['0363100012164997', '0363100012169178', '0363100012167922', '0363100012167910']) {
  const rows = await session.rows(session.tileOf(id)), styled = rows.map(r => r.styled as Feature);
  const f = styled.find(g => String(g.properties.id).endsWith(id))!;
  const context = new BuildingContextIndex(styled, boxOf).neighbors([f], g => g.properties.id === f.properties.id) as Feature[];
  const streets = shellStreets(REPO_ROOT, [f] as never);
  const ch = buildFeatureChunk([f] as never, 'photo', 'walls', streets, shellProfiles(REPO_ROOT), context as never) as unknown as Chunk;
  const seams = openSeams(ch, [f, ...context].flatMap(g => seamFootprints(g, [f, ...context], streets)), g => g.id === String(f.properties.id));
  assert.deepEqual(seams.map(s => `edge ${s.edge} ${(s.lenM * 100).toFixed(1)} cm`), [], `${id}: no open seam (12d40e24, 65294b6d)`);
}
// The two tiles round the notes, each one walls chunk: open seams counted, at most the measured remainder (2026-12-12,
// scripts/look/open-seam-census.ts; before the fix 203 and 118, all but 8 and 7 sub-decimetre edges). The remainder:
// 0.07-0.6 m jogs undrawn by another path (cut behind a stepped neighbour front, unconfirmed) and long walls at passages.
// A rise means seams came back.
for (const [tile, ceiling] of OPEN_SEAM_CEILING) {
  const { seams } = await tileSeams(session, tile);
  assert.ok(seams.length <= ceiling, `${tile}: ${seams.length} open seams, at most ${ceiling} (${seams.slice(0, 5).map(s => `${s.id.replace(/^.*\./, '')} e${s.edge} ${(s.lenM * 100).toFixed(1)} cm`).join(', ')})`);
}
console.log('wall mesh defect checks: passed');
