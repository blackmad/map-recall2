import assert from 'node:assert/strict';
import test from 'node:test';
import type {MaterialSoup} from './facadeCompare';
import {insetRing, layoutColumns, openingBlocked, wallRunOpenings, wallRuns, type OpeningRect, type XZ} from './wallRunOpenings';
import {measureWindowGrid} from './windowGridAudit';

// 60 x 20 m block whose south wall (z = 20) is split by OSM into three collinear edges of unequal length
const SPLIT: XZ[] = [[0, 0], [60, 0], [60, 20], [37, 20], [13.5, 20], [0, 20], [0, 0]];

test('wallRuns merges collinear edges and orients normals outward', () => {
  const runs = wallRuns(SPLIT);
  assert.equal(runs.length, 4);
  const south = runs.find(r => Math.abs(r.normal[1] - 1) < 1e-9)!;
  assert.ok(south, 'a run faces +z (outside)');
  assert.equal(Math.round(south.length), 60);
  assert.deepEqual(south.kinks, [], 'collinear vertices are not kinks');
  // the same ring wound the other way gives the same outward normals
  const rev = wallRuns([...SPLIT].reverse());
  assert.ok(rev.some(r => Math.abs(r.normal[1] - 1) < 1e-9));
});

test('wallRuns keeps a bump larger than maxSagitta as its own corner', () => {
  const bump: XZ[] = [[0, 0], [60, 0], [60, 20], [30, 20.5], [0, 20]];
  assert.equal(wallRuns(bump).length, 5);
  const slight: XZ[] = [[0, 0], [60, 0], [60, 20], [30, 20.1], [0, 20]];
  const runs = wallRuns(slight, {tolDeg: 1, maxSagitta: 0.15, kinkTol: 0.03});
  assert.equal(runs.length, 4, 'a 0.1 m sag within 1 degree merges');
  assert.equal(runs.find(r => r.length > 59 && Math.abs(r.normal[1]) > 0.99 && r.a[1] > 10)!.kinks.length, 1, 'and is remembered as a kink');
});

test('layoutColumns centres one grid and avoids kinks', () => {
  const {centres} = layoutColumns(20, {bay: 3, width: 1.5}, 0.6);
  assert.equal(centres.length, 6);
  assert.ok(Math.abs(centres[0] + centres[5] - 20) < 1e-9, 'centred');
  for (let i = 1; i < centres.length; i++) assert.ok(Math.abs(centres[i] - centres[i - 1] - 3) < 1e-9);
  const k = layoutColumns(20, {bay: 3, width: 1.5}, 0.6, [centres[2]], 0.3);
  assert.equal(k.centres.length, 5);
  assert.equal(k.dropped, 1);
});

test('insetRing offsets a rectangle inward on either winding', () => {
  const sq: XZ[] = [[0, 0], [10, 0], [10, 10], [0, 10]];
  for (const r of [sq, [...sq].reverse()]) {
    const ins = insetRing(r, 0.2);
    for (const p of ins) for (const c of p) assert.ok(Math.abs(c - 0.2) < 1e-9 || Math.abs(c - 9.8) < 1e-9, `${p}`);
  }
});

/** Outward-facing side walls of a prism (the audit reads the wall's outward side from its winding, as in a GLB). */
function extrude(ring: XZ[], base: number, top: number): number[] {
  const out: number[] = [];
  const area = ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  for (let i = 0; i < ring.length; i++) {
    let p = ring[i], q = ring[(i + 1) % ring.length];
    if (area > 0) [p, q] = [q, p];
    out.push(p[0], base, p[1], q[0], base, q[1], q[0], top, q[1], p[0], base, p[1], q[0], top, q[1], p[0], top, p[1]);
  }
  return out;
}
function soupOf(parts: Record<string, number[]>): MaterialSoup {
  const positions: number[] = [], indices: number[] = [], triMaterial: number[] = [];
  const names = Object.keys(parts);
  names.forEach((name, m) => {
    const v = parts[name];
    for (let i = 0; i < v.length / 3; i++) { positions.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]); indices.push(positions.length / 3 - 1); }
    for (let t = 0; t < v.length / 9; t++) triMaterial.push(m);
  });
  return {positions, indices, triMaterial, materials: names.map(name => ({name, rgb: [128, 128, 128] as [number, number, number]}))};
}
function box(dst: number[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
  const q = (a: number[], b: number[], c: number[], d: number[]) => dst.push(...a, ...b, ...c, ...a, ...c, ...d);
  q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
  q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
  q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
}

const SPEC = {rows: [0, 1, 2, 3].map(k => ({sill: 1 + 3.4 * k, head: 2.9 + 3.4 * k, bay: 3.6, width: 1.8, mullions: 1})), reveal: 0.18, endClear: 0.8, kinkClear: 0.3, minRun: 3, sill: {project: 0.05, height: 0.07}};

test('wall-run openings: one grid per wall, glass behind the wall plane (audit reads inset and on-grid)', () => {
  const res = wallRunOpenings(SPLIT, 0, 14, SPEC);
  assert.ok(res.openings > 40);
  const soup = soupOf({stone: [...res.wall, ...extrude(res.massRing, 0, 14)], glass: res.glass, frame: res.frame, sill: res.sill});
  const m = measureWindowGrid(soup);
  assert.equal(m.attached, m.glassPanes, 'every pane belongs to a wall');
  assert.equal(m.stickerFrac, 0);
  assert.ok(Math.abs(m.revealMedian + 0.16) < 0.02, `reveal ${m.revealMedian}`);
  assert.equal(m.offGrid, 0);
  const south = m.runs.find(r => r.normal[1] > 0.99 && r.panes.length > 20)!;
  assert.equal(south.pitch!.toFixed(2), '3.60');
});

test('audit flags the per-edge layout: pitch steps and stickers', () => {
  // the legacy pattern: floor(edge / 3.6) panes centred per OSM edge, 13 cm boxes 16 cm proud
  const wall = extrude([[0, 0], [60, 0], [60, 20], [0, 20]], 0, 14), glass: number[] = [];
  const edges: [number, number][] = [[0, 13.5], [13.5, 37], [37, 60]];
  for (const [x0, x1] of edges) {
    const L = x1 - x0, count = Math.floor(L / 3.6);
    for (let j = 0; j < count; j++) {
      const xc = x0 + L * (j + 0.5) / count;
      for (let y = 1.2; y < 12.4; y += 3.4) box(glass, xc - 1, xc + 1, y, y + 1.9, 20.1, 20.23);
    }
  }
  const m = measureWindowGrid(soupOf({stone: wall, glass}));
  assert.equal(m.stickerFrac, 1);
  const south = m.runs[0];
  assert.ok((south.pitchSteps ?? 0) + (south.breaks ?? 0) > 0, JSON.stringify(south));
  assert.ok(m.offGrid > 0.2, `offGrid ${m.offGrid}`);
});

// Stopera foyer slot (x -30..-17, z 13..32, 2026-12-05), in a local frame: the low brick block (0-5 m) ends at x = 0,
// the foyer (0-10 m) starts 0.5 m further at x = 0.5; a tall wing overlaps the low block behind its facade.
const box2 = (x0: number, x1: number, y0: number, y1: number) => (x: number, _z: number, y: number) => x >= x0 && x < x1 && y >= y0 && y < y1;
const lowBlock = box2(-20, 0, 0, 5), foyer = box2(0.5, 30, 0, 10), wingBehind = box2(-20, -0.3, 0, 22);
const solid = (fs: ((x: number, z: number, y: number) => boolean)[]) => (x: number, z: number, y: number) => fs.some(f => f(x, z, y));
const at = (x: number, sill: number, head: number, nx: number): OpeningRect => ({p0: [x, 0], p1: [x, 1.9], sill, head, normal: [nx, 0]});

test('openingBlocked: an opening facing the foyer across the 0.5 m slot is blocked at every height under the foyer roof', () => {
  for (const [sill, head] of [[1, 2.9], [4.3, 6.2], [7.6, 9.5]]) assert.equal(openingBlocked(at(0, sill, head, 1), solid([foyer])), true, `${sill}`);
});

test('openingBlocked: an open wall keeps its windows, also above a lower neighbour and over a part behind the facade', () => {
  assert.equal(openingBlocked(at(0, 1, 2.9, 1), () => false), false, 'nothing in front');
  // the foyer's wall facing the low block: blocked below its 5 m roof, open above it (the 8.95 m row)
  assert.equal(openingBlocked(at(0.5, 1, 2.9, -1), solid([lowBlock])), true);
  assert.equal(openingBlocked(at(0.5, 7.6, 9.5, -1), solid([lowBlock])), false);
  // the tall wing standing behind the low block's facade line never blocks the low block's own windows (inner-wall case)
  assert.equal(openingBlocked(at(0, 1, 2.9, 1), solid([wingBehind])), false);
  // a neighbour whose wall lies on the facade line within 5 cm blocks (shared party wall)
  assert.equal(openingBlocked(at(0, 1, 2.9, 1), solid([box2(0.03, 10, 0, 10)])), true);
});

test("'flat' mode (lod1 source): no skin, mass on the merged ring, one glass quad per group, a skipped column breaks a group", () => {
  const flat = wallRunOpenings(SPLIT, 0, 14, {...SPEC, mode: 'flat', flatGroup: 2});
  const full = wallRunOpenings(SPLIT, 0, 14, SPEC);
  assert.equal(flat.wall.length, 0);
  assert.equal(flat.frame.length + flat.sill.length, 0);
  assert.equal(flat.openings, full.openings);
  assert.deepEqual(flat.massRing, wallRuns(SPLIT).map(r => r.a));
  const quads = flat.glass.length / 18;
  assert.ok(quads < full.openings * 0.6 && quads >= full.openings / 2, `${quads} of ${full.openings}`);
  // drop every third column of the south wall: groups never bridge the gap
  let n = 0;
  const gapped = wallRunOpenings(SPLIT, 0, 14, {...SPEC, mode: 'flat', flatGroup: 2}, {skip: o => o.normal[1] > 0.99 && (n++ % 3 === 2)});
  for (let i = 0; i < gapped.glass.length; i += 18) {
    const xs = [gapped.glass[i], gapped.glass[i + 3], gapped.glass[i + 6]];
    assert.ok(Math.max(...xs) - Math.min(...xs) <= 2 * 3.6, 'a group spans at most two bays');
  }
});

test('lean skin (Stopera lod0 budget): reveal strips and wedge bars cut triangles, the audit reads the same grid', () => {
  const full = wallRunOpenings(SPLIT, 0, 14, {...SPEC, sill: undefined});
  const lean = wallRunOpenings(SPLIT, 0, 14, {...SPEC, sill: undefined, revealStrips: true, bars: 'wedge'});
  assert.equal(lean.openings, full.openings);
  assert.equal(lean.glass.length, full.glass.length);
  // one bar per opening: 12 -> 4 triangles; soffit and sill quads: one per row per run instead of one per opening
  assert.equal(lean.frame.length / 9, full.openings * 4);
  // a wedge's outer edges lie on the glass (no open boundary): every frame vertex is on the glass plane or on the ridge
  const depths = new Set<string>(); // the SPLIT south wall (z = 20) faces +z
  for (let i = 0; i < lean.frame.length; i += 3) if (lean.frame[i + 2] > 19) depths.add((20 - lean.frame[i + 2]).toFixed(3));
  assert.deepEqual([...depths].sort(), ['0.110', '0.160'], 'south-wall bar vertices on the glass (reveal .18 - gap .02) or the ridge (5 cm proud)');
  assert.equal(full.frame.length / 9, full.openings * 12);
  const rowsOnRuns = full.runs.filter(r => r.length >= SPEC.minRun).length * SPEC.rows.length;
  assert.ok(lean.wall.length / 9 <= full.wall.length / 9 - 4 * (full.openings - rowsOnRuns), `${lean.wall.length / 9} vs ${full.wall.length / 9}`);
  const m = measureWindowGrid(soupOf({stone: [...lean.wall, ...extrude(lean.massRing, 0, 14)], glass: lean.glass, frame: lean.frame}));
  assert.equal(m.attached, m.glassPanes);
  assert.equal(m.stickerFrac, 0);
  assert.equal(m.offGrid, 0);
  assert.ok(Math.abs(m.revealMedian + 0.16) < 0.02, `reveal ${m.revealMedian}`);
});
