import assert from 'node:assert/strict';
import test from 'node:test';
import type {MaterialSoup} from './facadeCompare';
import {measureWindowGrid} from './windowGridAudit';
import {convexHull, SET_IN_OPTIONS, setInWindows, subtractConvex, subtractRects} from './windowSetIn';

type V3 = [number, number, number];
const MATS = ['brick', 'glass', 'frame', 'dark', 'white', 'stone'];

/** Axis box as 12 outward-wound triangles, appended to a non-indexed soup. */
function box(soup: {positions: number[]; indices: number[]; triMaterial: number[]}, min: V3, max: V3, mat: string) {
  const [x0, y0, z0] = min, [x1, y1, z1] = max;
  const c = (i: number): V3 => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0];
  const faces = [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]];
  for (const [a, b, cc, d] of faces) for (const tri of [[a, b, cc], [a, cc, d]]) {
    for (const i of tri) { soup.indices.push(soup.positions.length / 3); soup.positions.push(...c(i)); }
    soup.triMaterial.push(MATS.indexOf(mat));
  }
}
const newSoup = () => ({positions: [] as number[], indices: [] as number[], triMaterial: [] as number[],
  materials: MATS.map(name => ({name, rgb: [128, 128, 128] as [number, number, number], slot: name === 'brick' ? 'brick' : name === 'glass' ? 'glass' : 'frame'}))});

/** A 12 x 9 m brick mass (front face z = 0, facing +z) with a 3 x 2 grid of 1.2 x 1.6 m panes standing 0.1 m proud. */
function facade(extra?: (s: ReturnType<typeof newSoup>) => void) {
  const s = newSoup();
  box(s, [0, 0, -8], [12, 9, 0], 'brick');
  for (const x of [2, 5.4, 8.8]) for (const y of [1.5, 5]) box(s, [x, y, 0], [x + 1.2, y + 1.6, 0.1], 'glass');
  extra?.(s);
  return s;
}
const area = (s: MaterialSoup, mat: number, added?: Map<number, number[]>, removed?: Set<number>) => {
  let a = 0;
  const tri = (p: number[]) => { const u = [p[3] - p[0], p[4] - p[1], p[5] - p[2]], v = [p[6] - p[0], p[7] - p[1], p[8] - p[2]]; return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; };
  for (let t = 0; t < s.indices.length / 3; t++) {
    if (s.triMaterial[t] !== mat || removed?.has(t)) continue;
    const p: number[] = []; for (let k = 0; k < 3; k++) { const i = s.indices[t * 3 + k] as number; p.push(s.positions[i * 3] as number, s.positions[i * 3 + 1] as number, s.positions[i * 3 + 2] as number); }
    a += tri(p);
  }
  const l = added?.get(mat) ?? [];
  for (let k = 0; k < l.length; k += 9) a += tri(l.slice(k, k + 9));
  return a;
};
/** The soup with removals applied and additions appended (what the builder adapter exports). */
function applied(s: ReturnType<typeof newSoup>, r: ReturnType<typeof setInWindows>) {
  const out = newSoup();
  for (let t = 0; t < s.indices.length / 3; t++) {
    if (r.removed.has(t)) continue;
    for (let k = 0; k < 3; k++) { const i = s.indices[t * 3 + k]; out.indices.push(out.positions.length / 3); out.positions.push(s.positions[i * 3], s.positions[i * 3 + 1], s.positions[i * 3 + 2]); }
    out.triMaterial.push(s.triMaterial[t]);
  }
  for (const [m, l] of r.added) for (let k = 0; k < l.length; k += 9) { for (let j = 0; j < 3; j++) { out.indices.push(out.positions.length / 3); out.positions.push(l[k + j * 3], l[k + j * 3 + 1], l[k + j * 3 + 2]); } out.triMaterial.push(m); }
  return out;
}

test('subtractRects leaves the polygon minus the hole, convex pieces, same winding', () => {
  const sq: [number, number][] = [[0, 0], [4, 0], [4, 3], [0, 3]];
  const pieces = subtractRects(sq, [{u0: 1, u1: 2, y0: 1, y1: 2}, {u0: 2.5, u1: 3.5, y0: 1, y1: 2}]);
  const a = (p: [number, number][]) => p.reduce((s, v, i) => { const q = p[(i + 1) % p.length]; return s + v[0] * q[1] - q[0] * v[1]; }, 0) / 2;
  assert.ok(Math.abs(pieces.reduce((s, p) => s + a(p), 0) - (12 - 2)) < 1e-9);
  assert.ok(pieces.every(p => a(p) > 0));
  assert.deepEqual(subtractRects(sq, [{u0: 5, u1: 6, y0: 0, y1: 1}]), [sq]);
});

test('sticker panes are set 0.15 m into the wall, the wall is cut and the reveal lined', () => {
  const s = facade();
  const before = measureWindowGrid(s);
  assert.equal(before.stickerFrac, 1);
  const brick0 = area(s, 0);
  const r = setInWindows(s);
  assert.equal(r.report.setIn, 6, JSON.stringify(r.report));
  const after = applied(s, r);
  const m = measureWindowGrid(after);
  assert.equal(m.panes, 6);
  assert.equal(m.stickerFrac, 0);
  assert.ok(Math.abs(m.revealMedian + 0.15) < 1e-6, String(m.revealMedian));
  // the wall loses six holes and gains four strips each: 6 * (-1.92 + 2 * (1.2 + 1.6) * (0.15 + lap))
  assert.ok(Math.abs(area(s, 0, r.added, r.removed) - (brick0 + 6 * (-1.2 * 1.6 + 2 * 2.8 * (0.15 + SET_IN_OPTIONS.lap)))) < 1e-6);
  // every glass vertex now lies behind the wall face
  const glassZ = s.indices.filter((_, k) => s.triMaterial[Math.floor(k / 3)] === 1).map(i => s.positions[i * 3 + 2]);
  assert.ok(Math.max(...glassZ) <= -0.15 + 1e-9);
});

test('dark style lines the reveal in the dark material', () => {
  const s = facade();
  const r = setInWindows(s, {style: 'dark', darkMaterial: 3});
  assert.ok(Math.abs(area(s, 3, r.added) - 6 * 2 * 2.8 * (0.15 + SET_IN_OPTIONS.lap)) < 1e-6);
});

test('a glazing bar inside the opening moves with the glass; mullion-split lights are one opening', () => {
  const s = newSoup();
  box(s, [0, 0, -8], [12, 9, 0], 'brick');
  box(s, [2, 2, 0], [2.6, 3.6, 0.1], 'glass');
  box(s, [2.7, 2, 0], [3.3, 3.6, 0.1], 'glass');
  box(s, [2.6, 2, 0.05], [2.7, 3.6, 0.14], 'frame'); // mullion between the lights
  for (const x of [6, 9]) box(s, [x, 2, 0], [x + 1.2, 3.6, 0.1], 'glass');
  const r = setInWindows(s);
  assert.equal(r.report.openings, 3);
  assert.equal(r.report.setIn, 3);
  const frameZ = s.indices.filter((_, k) => s.triMaterial[Math.floor(k / 3)] === 2).map(i => s.positions[i * 3 + 2]);
  assert.ok(Math.max(...frameZ) < 0, 'mullion went back with its lights');
});

test('thin walls get a shallower reveal or are skipped; neighbours block', () => {
  // a 0.2 m screen wall: glass 0.1 thick fits 0.09 m deep
  const thin = newSoup();
  box(thin, [0, 0, -0.2], [12, 9, 0], 'brick');
  for (const x of [2, 5.4, 8.8]) box(thin, [x, 3, 0], [x + 1.2, 4.6, 0.1], 'glass');
  const r = setInWindows(thin);
  assert.equal(r.report.setIn, 3);
  assert.equal(r.report.shallow, 3);
  // (the audit would read this pane from the wall's back face, nearer: a screen wall's glass is seen from both sides)
  const front = Math.max(...thin.indices.filter((_, k) => thin.triMaterial[Math.floor(k / 3)] === 1).map(i => thin.positions[i * 3 + 2]));
  assert.ok(Math.abs(front + 0.09) < 1e-6, String(front));
  // a 0.12 m wall cannot take a 0.1 m pane at the minimum depth
  const thinner = newSoup();
  box(thinner, [0, 0, -0.12], [12, 9, 0], 'brick');
  for (const x of [2, 5.4, 8.8]) box(thinner, [x, 3, 0], [x + 1.2, 4.6, 0.1], 'glass');
  assert.equal(setInWindows(thinner).report.skipped.thin, 3);
  // a solid 0.3 m in front of a pane (a neighbour's wall, a column): blocked, left alone
  const s = facade(f => box(f, [1.8, 1.3, 0.3], [3.4, 3.3, 0.5], 'brick'));
  const rb = setInWindows(s);
  assert.equal(rb.report.skipped.blocked, 1);
  assert.equal(rb.report.setIn, 5);
});

test('no stickers: nothing changes', () => {
  const s = newSoup();
  box(s, [0, 0, -8], [12, 9, 0], 'brick');
  const before = [...s.positions];
  const r = setInWindows(s);
  assert.equal(r.removed.size + r.added.size + r.report.movedVertices, 0);
  assert.deepEqual(s.positions, before);
});

test('excluded points leave their openings alone (the builder adapter feeds new gate offenders back)', () => {
  const s = facade();
  const r = setInWindows(s, {exclude: [[2.6, 2.3, 0.05]]});
  assert.equal(r.report.skipped.gate, 1);
  assert.equal(r.report.setIn, 5);
});

test('subtractConvex leaves the polygon minus a convex hole; clear of it the polygon stays whole', () => {
  const area2 = (p: [number, number][]) => p.reduce((t, v, i) => { const q = p[(i + 1) % p.length]; return t + v[0] * q[1] - q[0] * v[1]; }, 0) / 2;
  const sq: [number, number][] = [[0, 0], [4, 0], [4, 3], [0, 3]], tri: [number, number][] = [[1, 1], [2, 1], [1.5, 2]];
  const pieces = subtractConvex(sq, tri);
  assert.ok(Math.abs(pieces.reduce((t, p) => t + area2(p), 0) - 11.5) < 1e-9);
  assert.ok(pieces.every(p => area2(p) > 0));
  assert.deepEqual(subtractConvex(sq, [[5, 0], [6, 0], [6, 1]]), [sq]);
  assert.equal(convexHull([[0, 0], [1, 0], [2, 0], [2, 2], [0, 2], [1, 1]]).length, 4);
});

test('an arched light is set in through a hole of its own outline: no open corners, no wall left in front', () => {
  const s = newSoup();
  box(s, [0, 0, -8], [12, 9, 0], 'brick');
  const arch = (x: number) => {
    const out: [number, number][] = [[x - 0.6, 2], [x + 0.6, 2]];
    for (let i = 0; i <= 8; i++) out.push([x + 0.6 * Math.cos(Math.PI * i / 8), 3.4 + 0.6 * Math.sin(Math.PI * i / 8)]);
    const push = (p: V3, q: V3, r: V3) => { for (const v of [p, q, r]) { s.indices.push(s.positions.length / 3); s.positions.push(...v); } s.triMaterial.push(1); };
    for (let i = 1; i + 1 < out.length; i++) { push([...out[0], 0.1], [...out[i], 0.1], [...out[i + 1], 0.1]); push([...out[0], 0], [...out[i + 1], 0], [...out[i], 0]); }
    out.forEach((p, i) => { const q = out[(i + 1) % out.length]; push([...p, 0], [...q, 0], [...q, 0.1]); push([...p, 0], [...q, 0.1], [...p, 0.1]); });
  };
  for (const x of [2.5, 6, 9.5]) arch(x);
  const brick0 = area(s, 0), r = setInWindows(s);
  assert.equal(r.report.setIn, 3, JSON.stringify(r.report));
  const glass = 1.2 * 1.4 + 8 * 0.5 * 0.36 * Math.sin(Math.PI / 8), edge = 1.2 + 2 * 1.4 + 8 * 2 * 0.6 * Math.sin(Math.PI / 16);
  assert.ok(Math.abs(area(s, 0, r.added, r.removed) - (brick0 + 3 * (edge * (0.15 + SET_IN_OPTIONS.lap) - glass))) < 1e-6);
});

test('nothing hangs in the hole: a band let into the wall is cut through, a deep transom goes in with its window', () => {
  const s = facade(f => box(f, [0, 2.4, -0.5], [12, 2.6, 0], 'brick'));
  box(s, [2.0, 2.9, -0.4], [3.2, 2.95, 0.14], 'frame'); // a transom built 0.4 m into the wall
  const r = setInWindows(s), after = applied(s, r);
  assert.ok(r.report.setIn > 0, JSON.stringify(r.report));
  for (const [x, y] of r.report.openingsAt) for (let t = 0; t < after.triMaterial.length; t++) {
    if (after.triMaterial[t] === 1) continue;
    const v = [0, 1, 2].map(k => after.indices[t * 3 + k] * 3).map(i => [after.positions[i], after.positions[i + 1], after.positions[i + 2]]);
    const c = [0, 1, 2].map(a => (v[0][a] + v[1][a] + v[2][a]) / 3);
    assert.ok(!(Math.abs(c[0] - x) < 0.55 && Math.abs(c[1] - y) < 0.75 && c[2] > -0.1 && c[2] < 0.01), `left in the hole at ${c.map(q => q.toFixed(2))}, ${after.materials[after.triMaterial[t]].name}`);
  }
});

test('dropHidden keeps only the front of glass that went in, and changes nothing else', () => {
  const s = facade(), r = setInWindows(s, {dropHidden: true}), plain = setInWindows(facade());
  assert.deepEqual(r.report, {...plain.report, removedTriangles: plain.report.removedTriangles + 6 * 10});
  assert.deepEqual(r.added, plain.added);
  const glass = [...s.triMaterial.keys()].filter(t => s.triMaterial[t] === 1 && !r.removed.has(t));
  assert.equal(glass.length, 6 * 2);
  for (const t of glass) for (let k = 0; k < 3; k++) assert.ok(Math.abs(s.positions[s.indices[t * 3 + k] * 3 + 2] + SET_IN_OPTIONS.depth) < 1e-6, 'the front face stays');
});

test('relay: the cut wall is one sheet with holes, the same wall with no more triangles and no corner on another slanted edge', () => {
  const a = facade(), b = facade(), clip = setInWindows(a), r = setInWindows(b, {relay: true});
  assert.equal(r.report.setIn, 6);
  assert.ok(Math.abs(area(a, 0, clip.added, clip.removed) - area(b, 0, r.added, r.removed)) < 1e-6);
  assert.ok(r.report.addedTriangles <= clip.report.addedTriangles, `${r.report.addedTriangles} of ${clip.report.addedTriangles}`);
  const l = r.added.get(0)!, tris: V3[][] = [];
  for (let k = 0; k < l.length; k += 9) tris.push([0, 3, 6].map(j => [l[k + j], l[k + j + 1], l[k + j + 2]] as V3));
  const wall = tris.filter(t => t.every(p => Math.abs(p[2]) < 1e-9)), corners = wall.flat();
  assert.ok(wall.length > 0);
  for (const t of wall) t.forEach((p, i) => { const q = t[(i + 1) % 3], len = Math.min(Math.abs(q[0] - p[0]), Math.abs(q[1] - p[1])) < 1e-6 ? 0 : Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (const c of corners) { const k = ((c[0] - p[0]) * (q[0] - p[0]) + (c[1] - p[1]) * (q[1] - p[1])) / len; if (k > 1e-6 && k < len - 1e-6) assert.ok(Math.abs((c[0] - p[0]) * (q[1] - p[1]) - (c[1] - p[1]) * (q[0] - p[0])) / len > 1e-6, 'a corner lies on another piece\'s slanted edge'); } });
});

test('raised: a head stone behind the glass is cut with the wall and lined, a brick post in the window is kept', () => {
  const stone = (s: ReturnType<typeof newSoup>) => { for (const x of [2, 5.4, 8.8]) box(s, [x - 0.3, 2.6, 0], [x + 1.5, 3.4, 0.095], 'brick'); };
  assert.equal(setInWindows(facade(stone)).report.setIn, 3);
  const s = facade(stone), r = setInWindows(s, {raised: true, relay: true});
  assert.equal(r.report.setIn, 6, JSON.stringify(r.report));
  const after = applied(s, r);
  const l = r.added.get(0)!;
  // the head stone's own thickness is lined along the head and the upper 0.5 m of both jambs
  let lined = 0;
  for (let k = 0; k < l.length; k += 9) { const p = [0, 3, 6].map(j => [l[k + j], l[k + j + 1], l[k + j + 2]]); if (p.some(q => Math.abs(q[1] - 2.6) > 1e-6) && Math.min(...p.map(q => q[2])) > -1e-6 && Math.max(...p.map(q => q[2])) > 0.094 && Math.min(...p.map(q => q[2])) < 1e-6) lined += Math.hypot(...[[1, 2], [2, 0], [0, 1]].map(([a, b]) => (p[1][a] - p[0][a]) * (p[2][b] - p[0][b]) - (p[1][b] - p[0][b]) * (p[2][a] - p[0][a]))) / 2; }
  assert.ok(Math.abs(lined - 3 * 0.095 * (1.2 + 2 * 0.5)) < 1e-6, String(lined));
  // the underside of the stone, which crossed the window at 2.6 m, is gone from the hole and kept on either side of it
  let under = 0, inHole = 0;
  for (let i = 0; i < after.indices.length; i += 3) {
    if (after.triMaterial[i / 3] !== 0) continue;
    const p = [0, 1, 2].map(j => after.indices[i + j] * 3).map(v => [after.positions[v], after.positions[v + 1], after.positions[v + 2]]);
    if (p.some(q => Math.abs(q[1] - 2.6) > 1e-6)) continue;
    under++;
    if (p.some(q => q[0] > 2.01 && q[0] < 3.19)) inHole++;
  }
  assert.ok(under > 0 && inHole === 0, `${under} ${inHole}`);
  assert.equal(measureWindowGrid(after).stickerFrac, 0);
  const posts = (q: ReturnType<typeof newSoup>) => { for (const x of [2, 5.4, 8.8]) box(q, [x + 0.5, 1.5, -0.4], [x + 0.7, 3.1, 0.14], 'brick'); };
  const pa = facade(posts), pr = setInWindows(pa, {raised: true, relay: true});
  assert.equal(pr.report.setIn, 6, JSON.stringify(pr.report));
  for (let t = 0; t < pa.triMaterial.length; t++) if (pr.removed.has(t)) for (let k = 0; k < 3; k++) assert.ok(pa.positions[pa.indices[t * 3 + k] * 3 + 2] < 0.139, 'the post keeps its front');
});

test('raised: a white frame goes in although the stone surround shares its corners (Herengracht 475)', () => {
  // frame boards (0.05 before the glass) inside a stone border with the same outer corner points
  const s = facade(q => { for (const x of [2, 5.4, 8.8]) {
    for (const [x0, x1, y0, y1] of [[-0.1, 0, 1.5, 3.2], [1.2, 1.3, 1.5, 3.2], [-0.1, 1.3, 3.1, 3.2]]) box(q, [x + x0, y0, 0], [x + x1, y1, 0.14], 'white');
    for (const [x0, x1, y0, y1] of [[-0.24, -0.1, 1.5, 3.34], [1.3, 1.44, 1.5, 3.34], [-0.1, 1.3, 3.2, 3.34]]) box(q, [x + x0, y0, 0], [x + x1, y1, 0.14], 'stone');
  } });
  const r = setInWindows(s, {raised: true, relay: true});
  assert.equal(r.report.setIn, 6, JSON.stringify(r.report));
});

test('raised: a head board standing on top of the glass goes in with it (Fire station Dirk)', () => {
  const s = facade(q => { for (const x of [2, 5.4, 8.8]) box(q, [x, 3.1, 0.05], [x + 1.2, 3.155, 0.14], 'frame'); });
  const r = setInWindows(s, {raised: true, relay: true});
  assert.equal(r.report.setIn, 6, JSON.stringify(r.report));
  const after = applied(s, r), frame = s.materials.findIndex(m => m.name === 'frame');
  let front = -Infinity;
  for (let i = 0; i < after.indices.length; i++) if (after.triMaterial[Math.floor(i / 3)] === frame) front = Math.max(front, after.positions[after.indices[i] * 3 + 2]);
  assert.ok(front < 0, `the board still stands at ${front}`);
});

test('raised: a flat stone plate behind the glass is cut out and stone bars before it go in, ends and all (NIOD)', () => {
  const s = facade(q => { for (const x of [2, 5.4, 8.8]) {
    const at = q.positions.length / 3;
    box(q, [x - 0.11, 1.37, 0], [x + 1.31, 3.23, 0.09], 'stone');
    // only the plate's face
    for (let i = q.indices.length - 3; i >= 0; i -= 3) if (q.indices[i]! >= at && [0, 1, 2].some(j => q.positions[q.indices[i + j]! * 3 + 2]! < 0.089)) { q.indices.splice(i, 3); q.triMaterial.splice(i / 3, 1); }
    box(q, [x + 0.57, 1.37, 0.105], [x + 0.63, 3.23, 0.175], 'stone'); box(q, [x - 0.13, 2.4, 0.105], [x + 1.33, 2.46, 0.175], 'stone');
  } });
  s.materials.find(m => m.name === 'stone')!.slot = 'brick';
  const r = setInWindows(s, {raised: true, relay: true});
  assert.equal(r.report.setIn, 6, JSON.stringify(r.report));
  const after = applied(s, r), stone = s.materials.findIndex(m => m.name === 'stone');
  for (let i = 0; i < after.indices.length; i += 3) {
    if (after.triMaterial[i / 3] !== stone) continue;
    const c = [0, 1, 2].map(k => [0, 1, 2].reduce((a, j) => a + (after.positions[after.indices[i + j] * 3 + k] ?? 0) / 3, 0));
    assert.ok(!(c[0]! > 2.02 && c[0]! < 3.18 && c[1]! > 1.52 && c[1]! < 3.08 && c[2]! > 0.01), `stone left before the glass at ${c}`);
  }
});

test('raised: the hole ends at a pilaster that laps the side of the glass, the pilaster stays whole (Odeon)', () => {
  const s = facade(q => { for (const x of [2, 5.4, 8.8]) box(q, [x - 0.1, 0.5, -0.04], [x + 0.08, 8, 0.14], 'white'); });
  const r = setInWindows(s, {raised: true, relay: true}), white = MATS.indexOf('white');
  assert.equal(r.report.setIn, 6, JSON.stringify(r.report));
  assert.ok(![...r.removed].some(t => s.triMaterial[t] === white));
  const after = applied(s, r); let front = -Infinity;
  for (let i = 0; i < after.indices.length; i++) if (after.triMaterial[Math.floor(i / 3)] === white) front = Math.max(front, after.positions[after.indices[i]! * 3 + 2]!);
  assert.ok(Math.abs(front - 0.14) < 1e-6);
});

test('raised: a sill two centimetres under the glass: the hole runs on to it and the slit under the glass is closed (De Burcht)', () => {
  const s = facade(q => box(q, [1.5, 1.32, -0.05], [10.5, 1.48, 0.16], 'white'));
  const r = setInWindows(s, {raised: true, relay: true}), l = r.added.get(0)!;
  assert.equal(r.report.setIn, 6, JSON.stringify(r.report));
  let above = 0, riser = 0;
  for (let k = 0; k < l.length; k += 9) {
    const p = [0, 3, 6].map(j => [l[k + j]!, l[k + j + 1]!, l[k + j + 2]!] as const), area = Math.hypot(...[[1, 2], [2, 0], [0, 1]].map(([a, b]) => (p[1]![a!]! - p[0]![a!]!) * (p[2]![b!]! - p[0]![b!]!) - (p[1]![b!]! - p[0]![b!]!) * (p[2]![a!]! - p[0]![a!]!))) / 2;
    if (p.every(q => Math.abs(q[1] - 1.5) < 1e-6)) above += area;
    if (p.every(q => q[1] > 1.479 && q[1] < 1.501 && q[2] < -0.1)) riser += area;
  }
  assert.equal(above, 0); // no lining just above the sill
  assert.ok(Math.abs(riser - 3 * 1.2 * 0.02) < 1e-4, String(riser));
});

test('raised: a painted batten running on behind the glass is cut with the wall (the houseboats)', () => {
  const s = facade(q => { for (const x of [2, 5.4, 8.8]) box(q, [x + 0.5, 0.2, 0], [x + 0.56, 8.5, 0.07], 'dark'); });
  const r = setInWindows(s, {raised: true, relay: true}), dark = MATS.indexOf('dark');
  assert.equal(r.report.setIn, 6, JSON.stringify(r.report));
  const after = applied(s, r);
  for (let i = 0; i < after.indices.length; i += 3) {
    if (after.triMaterial[i / 3] !== dark) continue;
    const y = [0, 1, 2].map(j => after.positions[after.indices[i + j]! * 3 + 1]!);
    assert.ok(Math.max(...y) < 1.501 || Math.min(...y) > 6.599 || (Math.min(...y) > 3.099 && Math.max(...y) < 5.001), `a batten left in the window at ${y}`);
  }
});

test('raised: a window behind a panel of the wall is left alone, the panel stays whole', () => {
  const s = facade(q => { for (const x of [2, 5.4, 8.8]) box(q, [x - 0.2, 2.2, 0], [x + 1.4, 3.3, 0.102], 'brick'); }), r = setInWindows(s, {raised: true, relay: true});
  assert.equal(r.report.setIn, 3, JSON.stringify(r.report));
  assert.equal(r.report.blockedBy['shown wall'], 3);
});

test('relay: a window on the edge of its wall piece is cut from the sheet too, without clipping the pieces one by one', () => {
  // the wall in two storeys that meet at the upper windows' sills: those holes touch the seam
  const s = newSoup();
  box(s, [0, 0, -8], [12, 5, 0], 'brick'); box(s, [0, 5, -8], [12, 9, 0], 'brick');
  for (const x of [2, 5.4, 8.8]) for (const y of [1.5, 5]) box(s, [x, y, 0], [x + 1.2, y + 1.6, 0.1], 'glass');
  const brick0 = area(s, 0), r = setInWindows(s, {relay: true});
  assert.equal(r.report.setIn, 6, JSON.stringify(r.report));
  assert.ok(Math.abs(area(s, 0, r.added, r.removed) - (brick0 + 6 * ((2 * 1.2 + 2 * 1.6) * (0.15 + SET_IN_OPTIONS.lap) - 1.2 * 1.6))) < 1e-4);
  const l = r.added.get(0)!;
  for (let k = 0; k < l.length; k += 9) { const p = [0, 3, 6].map(j => [l[k + j], l[k + j + 1], l[k + j + 2]]); if (p.every(q => Math.abs(q[2]) < 1e-9 && q[1] >= 5 - 1e-9)) p.forEach((a, i) => { const b = p[(i + 1) % 3], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (Math.min(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) < 1e-6) return;
    for (let m = 0; m < l.length; m += 3) if (Math.abs(l[m + 2]) < 1e-9) { const t = ((l[m] - a[0]) * (b[0] - a[0]) + (l[m + 1] - a[1]) * (b[1] - a[1])) / len; if (t > 1e-6 && t < len - 1e-6) assert.ok(Math.abs((l[m] - a[0]) * (b[1] - a[1]) - (l[m + 1] - a[1]) * (b[0] - a[0])) / len > 1e-6, 'a corner on a slanted edge'); } }); }
});

test('raised: the glass in a door stays in the door', () => {
  const s = facade(q => box(q, [1.3, 0, 0], [3.9, 3.7, 0.06], 'dark')), r = setInWindows(s, {raised: true, relay: true});
  assert.equal(r.report.setIn, 5, JSON.stringify(r.report));
  assert.equal(r.report.blockedBy.door, 1);
});

test('raised: a frame of four boards round the glass stays in sight, the hole is as wide as the frame', () => {
  const s = facade(q => { for (const x of [2, 5.4, 8.8]) for (const y of [1.5, 5]) {
    for (const u of [x - 0.05, x + 1.17]) box(q, [u, y - 0.05, 0], [u + 0.08, y + 1.65, 0.13], 'frame');
    for (const v of [y - 0.05, y + 1.57]) box(q, [x - 0.05, v, 0], [x + 1.25, v + 0.08, 0.13], 'frame');
  } });
  const front = area(s, 0), r = setInWindows(s, {raised: true, relay: true});
  assert.equal(r.report.setIn, 6, JSON.stringify(r.report));
  const cut = (r.added.get(0) ?? []), xs = cut.filter((_, i) => i % 3 === 0);
  assert.ok(xs.some(x => Math.abs(x - 1.95) < 0.002) && xs.some(x => Math.abs(x - 3.25) < 0.002) && !xs.some(x => Math.abs(x - 2) < 0.002), 'cut at the frame');
  assert.ok(front > 0);
});

test('raised: a sill before the foot of the glass stays whole, the hole ends at its top', () => {
  const s = facade(q => { for (const x of [2, 5.4, 8.8]) for (const y of [1.5, 5]) box(q, [x - 0.08, y - 0.04, -0.05], [x + 1.28, y + 0.14, 0.3], 'frame'); }), r = setInWindows(s, {raised: true, relay: true});
  assert.equal(r.report.setIn, 6, JSON.stringify(r.report));
  const ys = (r.added.get(0) ?? []).filter((_, i) => i % 3 === 1);
  assert.ok(ys.some(y => Math.abs(y - 1.64) < 0.002) && !ys.some(y => Math.abs(y - 1.5) < 0.002), 'cut at the sill');
  assert.ok(![...r.removed].some(t => s.triMaterial[t] === 2), 'the sill stays');
});
