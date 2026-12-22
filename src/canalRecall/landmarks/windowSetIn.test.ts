import assert from 'node:assert/strict';
import test from 'node:test';
import type {MaterialSoup} from './facadeCompare';
import {measureWindowGrid} from './windowGridAudit';
import {convexHull, SET_IN_OPTIONS, setInWindows, subtractConvex, subtractRects} from './windowSetIn';

type V3 = [number, number, number];
const MATS = ['brick', 'glass', 'frame', 'dark'];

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
