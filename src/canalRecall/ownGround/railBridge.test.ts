// railBridge.ts: piers, girders and railings under the rail decks (lane rail-look round 3, 2026-10-31: "rail decks have
// no piers, girders or parapets").
import test from 'node:test';
import assert from 'node:assert/strict';
import { isStreetUnderRail, surveyedStreets, DE_BOGEN_PIER_HINTS, MASONRY_VIADUCT_BOXES, masonryViaductFloor, MIN_CLEAR_M, PIER, placePiers, pierSites, RAIL_PIER_SPAN_M, railBridgeMesh, underTest, type RailDeckStation, type UnderKind } from './railBridge.ts';
import { railMeshes, type RailWay } from './railTracks.ts';

/** A straight deck along x from 0 to `len`, top at `top`, stations every 2 m. */
const deck = (len: number, top = 6, shared = false): RailDeckStation[] => {
  const out: RailDeckStation[] = [];
  for (let s = 0; s <= len + 1e-9; s += 2) out.push({ p: [s, 0], n: [0, 1], k: 1, s, top, soffit: top - 1.1, left: 2.45, right: 2.45, sharedL: shared, sharedR: false });
  return out;
};
const pierXs = (m: { positions: number[]; colors?: number[] }, colour: number[]) => {
  const xs = new Set<number>();
  for (let i = 0; i < m.positions.length; i += 3) if (m.colors && Math.abs(m.colors[i] - colour[0]) < 1e-6 && Math.abs(m.colors[i + 1] - colour[1]) < 1e-6 && m.positions[i + 2] < 2) xs.add(Math.round(m.positions[i]));
  return [...xs].sort((a, b) => a - b);
};

test('rail bridge: a viaduct over land and a road gets column piers within its span, none on the road', async () => {
  const { RAIL_BRIDGE_COLOURS } = await import('./railBridge.ts');
  // 60 m over land, a 10 m wide road at x 25..35, ground at 0.
  const under = (x: number): UnderKind => (x > 25 && x < 35 ? 'road' : 'land');
  const st = deck(60);
  const r = railBridgeMesh({ stations: st, own: st.slice(1).map(() => true), ground: () => 0, under, far: false });
  assert.ok(r.stats.piers >= 3, `piers ${r.stats.piers}`);
  assert.equal(r.stats.girderMetres, 0);
  assert.equal(r.stats.viaductMetres, 60);
  const xs = pierXs(r.mesh, RAIL_BRIDGE_COLOURS.pier);
  for (const x of xs) assert.ok(x < 25 - PIER.halfLen || x > 35 + PIER.halfLen, `pier foot at x = ${x} on the road`);
  // Spacing: no gap over the span except where the road forces it.
  const sites = pierSites({ stations: st, own: [], ground: () => 0, under, far: false });
  assert.ok(sites.every(q => q.s < 25 - PIER.halfLen || q.s > 35 + PIER.halfLen));
});

test('rail bridge: no column in a cycle path that runs between a pier\'s edges and its middle', () => {
  // A wide deck; the path crosses slantwise over part of it (x 20..30 only between y 2 and 4, where no edge or middle is).
  const st = deck(60).map(q => ({ ...q, left: 6, right: 6 })), own = st.slice(1).map(() => true);
  const pathOver = (x0: number, x1: number) => (x: number, y: number): UnderKind => (x > x0 && x < x1 && y > 2 && y < 4 ? 'road' : 'land');
  for (const [x0, x1] of [[15, 22], [-100, 100]]) {
    const under = pathOver(x0, x1), r = railBridgeMesh({ stations: st, own, ground: () => 0, under, far: false });
    assert.ok(r.stats.piers >= 2, `piers ${r.stats.piers}`);
    const P = r.mesh.positions;
    let feet = 0;
    for (let i = 0; i < P.length; i += 3) if (P[i + 2] < 2) { feet++; assert.notEqual(under(P[i], P[i + 1]), 'road', `a column at ${P[i]},${P[i + 1]} in the path`); }
    assert.ok(feet > 0, 'columns still stand beside the path');
  }
});

test('rail bridge: no column in the surveyed path beside its mapped line; a pier with no column left is not drawn', () => {
  const st = deck(60).map(q => ({ ...q, left: 6, right: 6 })), own = st.slice(1).map(() => true);
  const base = { stations: st, own, ground: () => 0, under: () => 'land' as const, far: false };
  const inPath = (x: number, y: number) => y > 2 && y < 5, r = railBridgeMesh({ ...base, surveyed: inPath }), P = r.mesh.positions;
  assert.ok(r.stats.piers >= 2, `piers ${r.stats.piers}`);
  for (let i = 0; i < P.length; i += 3) if (P[i + 2] < 2) assert.ok(!inPath(P[i], P[i + 1]), `a column at ${P[i]},${P[i + 1]} in the surveyed path`);
  const none = railBridgeMesh({ ...base, surveyed: () => true });
  assert.equal(none.stats.piers, 0);
  assert.ok(none.mesh.positions.every((z, i) => i % 3 !== 2 || z > 2), 'nothing stands under the deck');
});

test('rail bridge: over water a through girder spans bank to bank, never a pier in the water', async () => {
  const { RAIL_BRIDGE_COLOURS, GIRDER } = await import('./railBridge.ts');
  const under = (x: number): UnderKind => (x > 8 && x < 52 ? 'water' : 'land');
  const st = deck(60);
  const r = railBridgeMesh({ stations: st, own: st.slice(1).map(() => true), ground: () => 0, under, far: false });
  assert.ok(r.stats.girderMetres > 0 && r.stats.railingMetres === 0);
  for (const x of pierXs(r.mesh, RAIL_BRIDGE_COLOURS.pier)) assert.ok(x <= 8 || x >= 52, `pier at x = ${x} in the water`);
  const zs = r.mesh.positions.filter((_, i) => i % 3 === 2);
  assert.ok(Math.abs(Math.max(...zs) - (6 + GIRDER.rise)) < 1e-6, 'the girder top stands over the ballast');
});

test('rail bridge: buried girder/parapet is omitted where a cycleway crosses above it (Sloterdijk 4.83720,52.38759, way 444752994)', async () => {
  const { GIRDER } = await import('./railBridge.ts');
  // 60 m rail bridge with water at x 0..10 (triggers girder style), elevated over water/land (ground 0),
  // then passing under an elevated plaza/cycleway at x 24..36 (ground 5.1, deck top 5.15, soffit 4.05).
  const st = deck(60, 5.15);
  const under = (x: number): UnderKind => (x < 10 ? 'water' : x >= 24 && x <= 36 ? 'road' : 'land');
  const ground = (x: number) => (x >= 24 && x <= 36 ? 5.1 : 0);
  const r = railBridgeMesh({ stations: st, own: st.slice(1).map(() => true), ground, under, far: false });
  const P = r.mesh.positions;
  // Girder still drawn over the open water/land spans (top reaches 5.15 + GIRDER.rise = 6.40).
  let openGirderVerts = 0, crossingGirderVerts = 0;
  for (let i = 0; i < P.length; i += 3) {
    if (P[i + 2] > 5.5) {
      if (P[i] > 25 && P[i] < 35) crossingGirderVerts++;
      if (P[i] < 10) openGirderVerts++;
    }
  }
  assert.ok(openGirderVerts > 0, `expected girder over water span (top ${5.15 + GIRDER.rise})`);
  assert.equal(crossingGirderVerts, 0, 'no girder parapet walling off the crossing cycleway');
});

test('rail bridge: no pier where the deck sits on its embankment, and placement spans the gaps', () => {
  const st = deck(40);
  const sites = pierSites({ stations: st, own: [], ground: x => (x < 10 ? 5.5 : 0), under: () => 'land', far: false });
  assert.ok(sites.every(q => q.s >= 10 - PIER.halfLen - PIER.margin), 'no pier over the embankment');
  assert.ok(6 - 1.1 - 5.5 < MIN_CLEAR_M);
  // Greedy: every gap at most the span where sites allow; a long gap without sites is spanned once.
  const p = placePiers([{ s: 5 }, { s: 12 }, { s: 20 }, { s: 60 }, { s: 70 }], 0, 80, RAIL_PIER_SPAN_M.viaduct);
  assert.deepEqual(p, [12, 20, 60, 70]);
});

test('rail bridge: a side shared with a neighbouring track has no railing; far ring has no posts', () => {
  const st = deck(30), own = st.slice(1).map(() => true), under = () => 'land' as const;
  const both = railBridgeMesh({ stations: st, own, ground: () => 0, under, far: false });
  const one = railBridgeMesh({ stations: deck(30, 6, true), own, ground: () => 0, under, far: false });
  assert.equal(both.stats.railingMetres, 60);
  assert.equal(one.stats.railingMetres, 30);
  const far = railBridgeMesh({ stations: st, own, ground: () => 0, under, far: true });
  assert.ok(far.stats.triangles < both.stats.triangles / 2, `far ${far.stats.triangles} vs near ${both.stats.triangles}`);
  // Not the cell's own: nothing.
  assert.equal(railBridgeMesh({ stations: st, own: own.map(() => false), ground: () => 0, under, far: false }).stats.triangles, 0);
});

test('rail bridge: underTest finds water, streets by their half width and tracks at grade', () => {
  const u = underTest((x) => x > 100, [{ points: [[0, 0], [0, 50]], half: 4 }], [[[20, 0], [20, 50]]]);
  assert.equal(u(150, 10), 'water');
  assert.equal(u(4.2, 10), 'road');
  assert.equal(u(5.0, 10), 'land');
  assert.equal(u(21.5, 10), 'rail');
  assert.equal(u(60, 10), 'land');
});

test('railMeshes: the structure is drawn only with `under`, and only under a bridge', () => {
  const way: RailWay = { kind: 'rail', bridge: true, service: false, points: [[0, 0], [60, 0]] };
  // Banks at +6 at both ends (the deck rides the line between them), a street level 0 between.
  const base = { ways: [way], inCell: () => true, height: (x: number) => (x < 1 || x > 59 ? 6 : 0) };
  assert.equal(railMeshes(base).structure.indices.length, 0, 'byte-identical without under');
  const r = railMeshes({ ...base, under: () => 'land' });
  assert.ok(r.structure.indices.length > 0 && (r.stats.structure?.piers ?? 0) > 0);
  const ground = railMeshes({ ...base, ways: [{ ...way, bridge: false }], under: () => 'land' });
  assert.equal(ground.structure.indices.length, 0);
});

test('rail bridge: masonry style draws brick piers, spandrel arches, and far simplification', async () => {
  const { RAIL_BRIDGE_COLOURS } = await import('./railBridge.ts');
  const st = deck(40, 8, false);
  const own = st.slice(1).map(() => true);
  const near = railBridgeMesh({ stations: st, own, ground: () => 0, under: () => 'land', far: false, style: 'masonry' });
  const far = railBridgeMesh({ stations: st, own, ground: () => 0, under: () => 'land', far: true, style: 'masonry' });
  assert.ok(near.stats.piers >= 3, `expected closer masonry piers, got ${near.stats.piers}`);
  assert.equal(near.stats.railingMetres, 0, 'masonry viaduct has brick parapet instead of steel railing');
  assert.ok(far.stats.triangles < near.stats.triangles, `far ${far.stats.triangles} vs near ${near.stats.triangles}`);
  const hasBrick = near.mesh.colors?.some((c, i) => i % 3 === 0 && Math.abs(c - RAIL_BRIDGE_COLOURS.brick[0]) < 0.01);
  assert.ok(hasBrick, 'masonry mesh should include brick-coloured vertices');
});

test('rail bridge: the Oostertoegang is steel decks on brick piers with stone caps, no arches and nothing on the road', async () => {
  const { RAIL_BRIDGE_COLOURS: C, isMasonryViaduct } = await import('./railBridge.ts');
  const box = MASONRY_VIADUCT_BOXES.find(b => b.id === 'oostertoegang-viaduct')!, x0 = 200, y0 = 900;
  assert.ok(x0 > box.minX && x0 + 60 < box.maxX && y0 > box.minY && y0 < box.maxY);
  assert.equal(isMasonryViaduct(x0, y0), false, 'no arch there (panorama TMX7316010203-002532_pano_0000_001849)');
  assert.equal(masonryViaductFloor(x0, y0, 6.5, 0.02), 6.5, 'the tracks keep their level');
  const st = deck(60, 8).map(q => ({ ...q, p: [q.p[0] + x0, y0] as [number, number] }));
  const under = (x: number): UnderKind => (x > x0 + 25 && x < x0 + 35 ? 'road' : 'land');
  const r = railBridgeMesh({ stations: st, own: st.slice(1).map(() => true), ground: () => 0, under, far: false });
  assert.ok(r.stats.piers >= 3, `piers ${r.stats.piers}`);
  assert.equal(r.stats.arches, 0);
  const has = (c: readonly number[]) => r.mesh.colors!.some((v, i) => i % 3 === 0 && c.every((w, k) => Math.abs(r.mesh.colors![i + k] - w) < 1e-6));
  assert.ok(has(C.brick) && has(C.archTrim), 'brick with a stone cap');
  assert.ok(!has(C.pier) && !has(C.archInfill), 'no concrete column, no dark infill');
  // The map splits the bridge mid-road: the part without water has the same steel girder as the part over it (2026-12-22).
  assert.equal(r.stats.viaductMetres, 0); assert.ok(r.stats.girderMetres > 59, `girder ${r.stats.girderMetres} m`);
  for (let i = 0; i < r.mesh.positions.length; i += 3) if (r.mesh.positions[i + 2] < 4) assert.ok(r.mesh.positions[i] <= x0 + 25 || r.mesh.positions[i] >= x0 + 35, `something stands on the road at ${r.mesh.positions[i] - x0}`);
});

test("De Bogen's arches begin at the road through the viaduct: none west of it (Tussen de Bogen)", async () => {
  const { isMasonryViaduct } = await import('./railBridge.ts');
  for (const [x, y, arch] of [[-985, 1655, true], [-978, 1665, true], [-900, 1570, true], [-1003, 1653, false], [-996, 1661, false], [-1030, 1684, false], [-1012, 1705, false], [-1060, 1715, false]] as const) assert.equal(isMasonryViaduct(x, y), arch, `${x},${y}`);
});

test('the first arch beside the road through the viaduct stands on a pier, and none hangs over the road', async () => {
  const { RAIL_BRIDGE_COLOURS: C } = await import('./railBridge.ts');
  const w = MASONRY_VIADUCT_BOXES.find(b => b.id === 'haarlemmer-houttuinen-bogen')!.archWest!, x0 = (w[0][0] + w[1][0]) / 2, y0 = (w[0][1] + w[1][1]) / 2;
  const st = deck(40, 8).map(q => ({ ...q, p: [q.p[0] + x0, q.p[1] + y0] as [number, number] }));
  // The road still runs under the row's first 6 m.
  const m = railBridgeMesh({ stations: st, own: st.slice(1).map(() => true), ground: () => 0, under: x => (x < x0 + 6 ? 'road' : 'land'), far: false, style: 'masonry' }).mesh;
  let foot = Infinity, vault = Infinity;
  for (let i = 0; i < m.positions.length; i += 3) {
    const x = m.positions[i] - x0; if (m.positions[i + 2] < 0.5) foot = Math.min(foot, x);
    if (C.archShadow.every((c, k) => Math.abs(m.colors![i + k] - c) < 1e-6)) vault = Math.min(vault, x);
  }
  assert.ok(foot > 5.9 && foot < 8, `first pier at ${foot.toFixed(1)} m`);
  assert.ok(vault > foot, `first arch at ${vault.toFixed(1)} m, its pier at ${foot.toFixed(1)} m`);
});

test('a road through the viaduct counts as under it, a tunnel and an arcade do not', async () => {
  const { passesAtGrade } = await import('./railBridge.ts');
  assert.ok(passesAtGrade({ highway: 'residential' }) && passesAtGrade({ highway: 'residential', tunnel: 'building_passage' }));
  assert.ok(!passesAtGrade({ highway: 'residential', tunnel: 'yes' }) && !passesAtGrade({ highway: 'footway', tunnel: 'building_passage' }));
});

test('piers stand beside a pavement along a brick viaduct, never in a road that crosses it', async () => {
  const { pierSites } = await import('./railBridge.ts');
  const st = deck(60, 8), input = (under: (x: number, y: number) => UnderKind) => ({ stations: st, own: st.slice(1).map(() => true), ground: () => 0, under, far: false, style: 'masonry' as const });
  const along = pierSites(input((_, y) => (y > st[0].left - 0.6 ? 'road' : 'land')));
  assert.ok(along.length > 40, `${along.length} sites beside the pavement`);
  const across = pierSites(input(x => (x > 25 && x < 35 ? 'road' : 'land')));
  assert.ok(across.length > 20 && across.every(q => q.s < 25 || q.s > 35), 'the road stays clear');
});

test('rail bridge: masonry viaduct keeps brick over land/road even when part of the way crosses water', () => {
  const st = deck(40, 8, false);
  const own = st.slice(1).map(() => true);
  // Water only on s = 0..10; land/road on s = 10..40 (like Station West / De Bogen).
  const r = railBridgeMesh({ stations: st, own, ground: () => 0, under: (x) => (x < 10 ? 'water' : x > 20 && x < 30 ? 'road' : 'land'), far: false, style: 'masonry' });
  assert.ok(r.stats.girderMetres > 0 && r.stats.girderMetres <= 12, `expected girder only on water span, got ${r.stats.girderMetres}`);
  assert.ok(r.stats.viaductMetres >= 25, `expected masonry viaduct on land/road, got ${r.stats.viaductMetres}`);
});

test('rail bridge: masonry piers align to De Bogen retail-gap hints and seal the outer gap', async () => {
  const { DE_BOGEN_PIER_HINTS, PIER } = await import('./railBridge.ts');
  // Synthetic 20 m run passing directly over two consecutive De Bogen gap hints near Beeldhouwschool.
  const a = DE_BOGEN_PIER_HINTS[26], b = DE_BOGEN_PIER_HINTS[27];
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const st: RailDeckStation[] = [-8, 0, len, len + 8].map(s => ({
    p: [a[0] + ux * s, a[1] + uy * s], n: [nx, ny], k: 1, s, top: 6.2, soffit: 5.1, left: 2.45, right: 2.45, sharedL: false, sharedR: false,
  }));
  const r = railBridgeMesh({ stations: st, own: st.slice(1).map(() => true), ground: () => 0.5, under: () => 'land', far: false, style: 'masonry' });
  assert.ok(r.stats.piers >= 2, `expected hinted piers at both gaps, got ${r.stats.piers}`);
  // Outer pier vertices should extend past 2.45 m by PIER.retailGapOutM.
  let maxOut = 0;
  for (let i = 0; i < r.mesh.positions.length; i += 3) {
    const px = r.mesh.positions[i] - a[0], py = r.mesh.positions[i + 1] - a[1];
    maxOut = Math.max(maxOut, Math.abs(px * nx + py * ny));
  }
  assert.ok(maxOut >= 2.45 + PIER.retailGapOutM - 0.15, `expected pier extended to seal retail gap, got ${maxOut.toFixed(2)}`);
});

test('rail bridge: De Bogen\'s masonry floor tapers toward its east edge and every bay keeps the full floor', () => {
  // Lane ground-rail-ends 2026-12-18: the 6.5 m floor stood 1.7 m over the embankment where the tracks leave the box.
  const box = MASONRY_VIADUCT_BOXES.find(b => b.id === 'haarlemmer-houttuinen-bogen')!, y = (box.minY + box.maxY) / 2, T = box.eastTaperM!;
  assert.equal(masonryViaductFloor(box.maxX - T - 1, y, 6.5, 0.03), 6.5);
  assert.ok(Math.abs(masonryViaductFloor(box.maxX, y, 6.5, 0.03) - (6.5 - 0.03 * T)) < 1e-9);
  assert.ok(masonryViaductFloor(box.maxX - 10, y, 6.5, 0.03) < masonryViaductFloor(box.maxX - 40, y, 6.5, 0.03));
  for (const [x, yy] of DE_BOGEN_PIER_HINTS) assert.equal(masonryViaductFloor(x, yy, 6.5, 0.03), 6.5, `bay at ${x},${yy}`);
  assert.equal(masonryViaductFloor(box.maxX + 1, y, 6.5, 0.03), -Infinity);
});

// Lane ij-viaduct-notes-20261218: David's ride on d83c549 (default flags), the IJ rail viaduct strip.
test('rail bridge: a masonry bay is a round vault, its pier runs to the crown, and shared sides meet', async () => {
  const { ARCH_CROWN_M, archRise, RAIL_BRIDGE_COLOURS: C } = await import('./railBridge.ts');
  const st = deck(40, 6.2), own = st.slice(1).map(() => true);
  const r = railBridgeMesh({ stations: st, own, ground: () => 0.5, under: () => 'land', far: false, style: 'masonry' });
  assert.ok(r.stats.arches >= 4, `arches ${r.stats.arches}`);
  const soffit = 6.2 - 1.1, crown = soffit - ARCH_CROWN_M;
  let lowVault = Infinity, pierTop = -Infinity, infill = 0;
  for (let i = 0; i < r.mesh.positions.length; i += 3) {
    const c = [r.mesh.colors![i], r.mesh.colors![i + 1], r.mesh.colors![i + 2]], z = r.mesh.positions[i + 2];
    const is = (k: readonly number[]) => Math.abs(c[0] - k[0]) < 1e-6 && Math.abs(c[1] - k[1]) < 1e-6 && Math.abs(c[2] - k[2]) < 1e-6;
    if (is(C.archShadow)) lowVault = Math.min(lowVault, z);
    if (is(C.brick) && Math.abs(r.mesh.positions[i + 1]) < 2.4) pierTop = Math.max(pierTop, z);
    if (is(C.archInfill)) infill++;
  }
  // 40f97d57 / 37069307 ("why these empty block walls?"): the vault springs about half its span under the crown, not 0.7 m.
  assert.ok(crown - lowVault > 2, `vault rise ${(crown - lowVault).toFixed(2)} m`);
  assert.ok(Math.abs(archRise(5, crown, 0.5) - 2.5) < 1e-9, 'a 5 m bay rises 2.5 m');
  assert.ok(infill > 0, 'the bays show their infill, not blank brick');
  assert.ok(pierTop >= crown - 1e-6, `pier top ${pierTop.toFixed(2)} under the crown ${crown.toFixed(2)}: a hole over the pier`);
  // A shared side (the next track's slab) carries the pier on to the slab edge plus the merge overlap: no slit between two tracks' piers (40f97d57 "gap").
  const sh = deck(40, 6.2, true), rs = railBridgeMesh({ stations: sh, own, ground: () => 0.5, under: () => 'land', far: false, style: 'masonry' });
  let reach = -Infinity;
  for (let i = 0; i < rs.mesh.positions.length; i += 3) if (rs.mesh.positions[i + 2] < 1) reach = Math.max(reach, rs.mesh.positions[i + 1]);
  assert.ok(reach >= 2.45 + 0.05 - 1e-6, `shared-side pier reaches ${reach.toFixed(2)} m`);
});

test('rail bridge: a girder span\'s pier is a column row beside a passage with headroom, a bank wall elsewhere', () => {
  // 80 m, water at x 20..40 (a girder run), a path at x 46..49 under the deck; ground 0 (soffit 4.9 over it) or 3.5 (soffit 1.4).
  const st = deck(80), own = st.slice(1).map(() => true);
  const withPath = (x: number): UnderKind => (x > 20 && x < 40 ? 'water' : x > 46 && x < 49 ? 'road' : 'land');
  const noPath = (x: number): UnderKind => (x > 20 && x < 40 ? 'water' : 'land');
  const high = railBridgeMesh({ stations: st, own, ground: () => 0, under: withPath, far: false });
  const low = railBridgeMesh({ stations: st, own, ground: () => 3.5, under: withPath, far: false });
  const bank = railBridgeMesh({ stations: st, own, ground: () => 0, under: noPath, far: false });
  assert.ok(high.stats.girderMetres > 0 && high.stats.pierColumns > 0, `columns ${high.stats.pierColumns}/${high.stats.piers}`);
  assert.equal(low.stats.pierColumns, 0, 'no headroom: pier walls');
  assert.ok(bank.stats.piers > 0 && bank.stats.pierColumns === 0, 'no passage beside the piers: bank walls');
});

test('regression: De Bogen\'s brick arches end at the Westerdok (Westerdokskade, notes 74f82954 8c1537f3 fabf8259)', async () => {
  const { isMasonryViaduct } = await import('./railBridge.ts');
  const box = MASONRY_VIADUCT_BOXES.find(b => b.id === 'haarlemmer-houttuinen-bogen')!;
  // The cycle path under the deck at 52.3826, 4.8909 (local -620, 1395) and the deck over the Westerdokskade quay (-660, 1380):
  // steel deck on columns (panorama recording_2025-06-16_03-46-32_00369), not brick arches hanging over the path.
  for (const [x, y] of [[-660, 1380], [-640, 1370], [-700, 1420]] as const) assert.equal(isMasonryViaduct(x, y), false, `${x},${y}`);
  // De Bogen proper (every retail-bay hint) keeps its arches, and the floor's taper still reaches the box's east edge.
  for (const [x, y] of DE_BOGEN_PIER_HINTS) assert.ok(isMasonryViaduct(x, y), `bay ${x},${y}`);
  assert.ok(masonryViaductFloor(box.maxX - 1, (box.minY + box.maxY) / 2, 6.5, 0.03) > -Infinity);
  // A run across the boundary is drawn as two (railTracks.ts structureRun): its east pieces are not brick.
  const pts: [number, number][] = [[-760, 1450], [-730, 1435], [-700, 1420], [-660, 1395], [-620, 1375]];
  const way: RailWay = { kind: 'rail', bridge: true, service: false, points: pts };
  const r = railMeshes({ ways: [way], inCell: () => true, height: () => 0, under: (x) => (x > -710 && x < -642 ? 'water' : 'land') } as Parameters<typeof railMeshes>[0]);
  const C = (await import('./railBridge.ts')).RAIL_BRIDGE_COLOURS;
  let eastBrick = 0, westBrick = 0;
  const m = r.structure;
  for (let i = 0; i < m.positions.length; i += 3) {
    if (!m.colors || Math.abs(m.colors[i] - C.brick[0]) > 1e-6 || Math.abs(m.colors[i + 1] - C.brick[1]) > 1e-6) continue;
    if (m.positions[i] > -705) eastBrick++; else westBrick++;
  }
  assert.ok(r.stats.styleSplits! >= 1, 'the run is split at the arches\' end');
  assert.equal(eastBrick, 0, 'brick east of the Westerdok\'s west bank');
  assert.ok(westBrick > 0, 'De Bogen side keeps its brick');
});

test('rail bridge: the surveyed roadway keeps pillars out, the tram\'s gravel bed does not (Czaar Peterstraat)', () => {
  const square = (x: number) => [[x * 10, 0, 100, 0, 0, 100, -100, 0]]; // 10 x 10 m from (x, 0), in the cells' delta decimetres
  const cell = { version: 3, key: '0_0', kerbs: [], coverWays: [], surfaces: [{ k: 'asphalt', c: 'carriage', h: 0, r: square(0) }, { k: 'gravel', c: 'carriage', h: 0, r: square(20) }, { k: 'asphalt', c: 'cycle', h: 0, r: square(40) }, { k: 'asphalt', c: 'carriage', h: 1, r: square(60) }] } as unknown as Parameters<typeof surveyedStreets>[0][number];
  const at = surveyedStreets([cell], [[[0, 5], [80, 5]]])!;
  assert.deepEqual([5, 25, 45, 65].map(x => at(x, 5)), [true, false, true, false]);
});

test('rail bridge: lower-level road/footway bridges (layer <= 1) keep viaduct columns out; overhead bridges (layer >= 2), tunnels and tramways stay excluded', () => {
  assert.equal(isStreetUnderRail({ highway: 'cycleway' }), true);
  // Sloterdijk / Duivendrecht / Spaklerweg concourses (bridge=yes, layer=1) and Strawinskylaan (bridge=viaduct, layer=1)
  assert.equal(isStreetUnderRail({ highway: 'footway', bridge: 'yes', layer: '1', level: '1' }), true);
  assert.equal(isStreetUnderRail({ highway: 'tertiary', bridge: 'viaduct', layer: '1', name: 'Strawinskylaan' }), true);
  // Overhead highway/pedestrian overpass above a rail viaduct stays excluded
  assert.equal(isStreetUnderRail({ highway: 'footway', bridge: 'yes', layer: '2' }), false);
  // Tunnels and tram-only ways stay excluded
  assert.equal(isStreetUnderRail({ highway: 'tertiary', tunnel: 'yes' }), false);
  assert.equal(isStreetUnderRail({ railway: 'tram' }), false);
});

test('rail bridge: tight-clearance edge beam stops flush at soffit over roads (Cruquiuskade/Zeeburgerpad w124840798, w501057682)', () => {
  const mkStations = (top: number) => [0, 10, 20].map((x, i) => ({
    p: [x, 0] as [number, number], n: [0, 1] as [number, number], k: 1, s: i * 10,
    top, soffit: top - 1.1, left: 2.45, right: 2.45, sharedL: false, sharedR: false,
  }));
  // Tight bridge: soffit at 2.55 m over road at z=0 -> fascia must stop at soffit (2.55), not dip to 2.40.
  const tight = railBridgeMesh({ stations: mkStations(3.65), own: [true, true], ground: () => 0, under: () => 'road', far: false });
  let minZ = Infinity;
  for (let i = 0; i < tight.mesh.positions.length; i += 3) minZ = Math.min(minZ, tight.mesh.positions[i + 2]);
  assert.ok(minZ >= 2.54, `tight edge beam dipped to z=${minZ.toFixed(2)} (expected >= 2.55)`);
  // Normal bridge: soffit at 3.90 m over road at z=0 -> fascia keeps its 0.15 m drop (3.75).
  const normal = railBridgeMesh({ stations: mkStations(5.0), own: [true, true], ground: () => 0, under: () => 'road', far: false });
  let normMinZ = Infinity;
  for (let i = 0; i < normal.mesh.positions.length; i += 3) normMinZ = Math.min(normMinZ, normal.mesh.positions[i + 2]);
  assert.ok(normMinZ <= 3.76 && normMinZ >= 3.74, `normal edge beam minZ=${normMinZ.toFixed(2)} (expected 3.75)`);
});

test('rail bridge: openUnder keeps concrete piers out of pedestrian building passages (Amstel Julianapassage w422954807) without affecting masonry arcades', () => {
  const stations = [0, 10, 20, 30, 40].map((x, i) => ({
    p: [x, 0] as [number, number], n: [0, 1] as [number, number], k: 1, s: i * 10,
    top: 4.5, soffit: 3.4, left: 2.45, right: 2.45, sharedL: false, sharedR: false,
  }));
  const inPassage = (x: number) => x >= 15 && x <= 25;
  const concreteSites = pierSites({ stations, own: [true, true, true, true], ground: () => 0, under: () => 'land', openUnder: inPassage, far: false, style: 'concrete' });
  assert.equal(concreteSites.some(s => s.s >= 15 && s.s <= 25), false, 'no concrete pier site inside building_passage');
  const masonrySites = pierSites({ stations, own: [true, true, true, true], ground: () => 0, under: () => 'land', openUnder: inPassage, far: false, style: 'masonry' });
  assert.ok(masonrySites.some(s => s.s >= 15 && s.s <= 25), 'masonry viaduct keeps its piers');
});
