import assert from 'node:assert/strict';
import test from 'node:test';
import type * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {bellGable, bellSide, copingSection, gableFace, lightOutline, mouldingGeometry, scrollNeckGable, type GableLight, type V2} from './canal-gables';
import type {NeckGableSpec} from './neck-gable';
import {opening, resetFaces, face, flushFaces, type OpenOpts} from './modern-front-kit';
import {pointedHead} from './hand-block-kit';

const f = {origin: [0, 0] as V2, tangent: [1, 0] as V2, n: [0, 1] as V2};
type Tri = [number, number, number][];
const trisOf = (g: T.BufferGeometry): Tri[] => {
  const p = (g.index ? g.toNonIndexed() : g).getAttribute('position');
  return Array.from({length: p.count / 3}, (_, i) => [0, 1, 2].map(k => [p.getX(i * 3 + k), p.getY(i * 3 + k), p.getZ(i * 3 + k)] as [number, number, number]));
};
const volume = (ts: Tri[]) => ts.reduce((s, [a, b, c]) => s + (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6, 0);
/** Directed edges with no partner running the other way: none on a closed, consistently wound solid. */
const openEdges = (ts: Tri[]) => {
  const key = (v: number[]) => v.map(x => Math.round(x * 1e4)).join(','), n = new Map<string, number>();
  for (const t of ts) for (let i = 0; i < 3; i++) {
    const a = key(t[i]), b = key(t[(i + 1) % 3]);
    if (a === b) continue;
    n.set(`${a}|${b}`, (n.get(`${a}|${b}`) ?? 0) + 1); n.set(`${b}|${a}`, (n.get(`${b}|${a}`) ?? 0) - 1);
  }
  return [...n.values()].filter(v => v !== 0).length;
};
function recorder() {
  const parts: {c: string; ts: Tri[]}[] = [];
  return {parts, b: {add: (g: T.BufferGeometry, c: string) => { parts.push({c, ts: trisOf(g)}); }} as unknown as BuildingTools};
}
const facingArea = (ts: Tri[], z?: number) => ts.reduce((s, [a, b, c]) => {
  if (z !== undefined && [a, b, c].some(v => Math.abs(v[2] - z) > 1e-3)) return s;
  return s + ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
}, 0);

const SPEC: NeckGableSpec = {x0: 0, x1: 5, axis: 2.5, neckHalf: 1.1, shoulderY: 10, clawTopY: 12, corniceY: 12.6, corniceH: 0.25, corniceHalf: 1.35, apexY: 13.6, crown: 'segment', thick: 0.4};

test('a moulding is a closed solid facing out, whichever way its path runs and round a sharp corner', () => {
  const path: V2[] = [[2, 0], [1.8, 1], [1.2, 1.6], [0, 1.6], [0, 3]];
  for (const p of [path, path.slice().reverse()]) {
    const ts = trisOf(mouldingGeometry(p, copingSection(0.2, 0.1, 0.1)));
    assert.equal(openEdges(ts), 0);
    assert.ok(volume(ts) > 0.05, String(volume(ts)));
  }
});

test('bellSide runs in from the foot to the waist and out again to the ear, mirrored left and right', () => {
  const r = bellSide(SPEC, 1, 0.3), l = bellSide(SPEC, -1, 0.3), x = r.map(p => p[0] - SPEC.axis);
  assert.ok(Math.abs(x[0] - 2.2) < 1e-6 && Math.abs(Math.min(...x) - SPEC.neckHalf) < 1e-6 && x[x.length - 1] > SPEC.neckHalf + 0.1);
  r.forEach((p, i) => { assert.ok(Math.abs(p[0] + l[i][0] - 2 * SPEC.axis) < 1e-9); if (i) assert.ok(p[1] >= r[i - 1][1] - 1e-9); });
});

test('a light is cut through the gable: its area is missing from the face, with glass and a frame behind it', () => {
  const box: V2[] = [[0, 10], [5, 10], [5, 14], [0, 14]];
  for (const head of ['flat', 'segment', 'round', 'oval'] as const) {
    const light: GableLight = {s: 2.5, w: 1, y: [11, 12.4], head}, area = (o: V2[]) => o.reduce((s, p, i) => { const q = o[(i + 1) % o.length]; return s + (p[0] * q[1] - q[0] * p[1]) / 2; }, 0);
    const {b, parts} = recorder();
    gableFace(b, f, box, 0.4, 'brick', 0, [light]);
    const wall = parts.find(p => p.c === 'brick')!.ts;
    assert.ok(Math.abs(facingArea(wall, 0) - (20 - area(lightOutline(light)))) < 1e-3, `${head}: ${facingArea(wall, 0)}`);
    assert.equal(openEdges(wall), 0, head);
    assert.ok(parts.some(p => p.c === 'glass') && parts.some(p => p.c === 'frame'), head);
    for (const p of parts.filter(q => q.c !== 'brick')) for (const v of p.ts.flat()) assert.ok(v[2] < 0 && v[2] > -0.4, `${head} ${p.c} stands in the wall's depth`);
  }
});

test('the gables stay between the house\'s sides and the top named, every carved part closed', () => {
  const lights: GableLight[] = [{s: 2.5, w: 0.9, y: [10.3, 11.4]}];
  const builds: [string, (b: BuildingTools) => void][] = [
    ...(['scroll', 'vase', 'carved'] as const).map(kind => [`bell ${kind}`, (b: BuildingTools) => bellGable(b, f, SPEC, {brick: 'brick', stone: 'stone', lights,
      feet: kind === 'scroll' ? {kind, r: 0.25} : kind === 'vase' ? {kind, h: 0.6} : {kind, w: 0.9, h: 0.7}})] as [string, (b: BuildingTools) => void]),
    ['scrolled neck', b => scrollNeckGable(b, f, SPEC, {brick: 'brick', stone: 'stone', lights, crownHalf: 0.8, shell: true})],
    ['garlanded neck', b => scrollNeckGable(b, f, SPEC, {brick: 'brick', stone: 'stone', lights, wings: 'garland'})],
  ];
  for (const [name, build] of builds) {
    const {b, parts} = recorder();
    build(b);
    const v = parts.flatMap(p => p.ts.flat());
    assert.ok(Math.min(...v.map(p => p[0])) > -0.12 && Math.max(...v.map(p => p[0])) < 5.12, name);
    assert.ok(Math.abs(Math.max(...v.map(p => p[1])) - SPEC.apexY) < 0.12, `${name} ${Math.max(...v.map(p => p[1]))}`);
    parts.forEach((p, i) => { assert.equal(openEdges(p.ts), 0, `${name} part ${i} ${p.c}`); assert.ok(volume(p.ts) > 0, `${name} part ${i} ${p.c}`); });
  }
});

test('an arched sash faces the street (its frame turned inward is culled in the game)', () => {
  for (const [spring, apex, segmental] of [[2, 2.25, true], [2, 2.7, true]] as const) {
    const {b, parts} = recorder();
    pointedHead(b, {f, len: 5}, 2.5, 1.4, spring, apex, 0.17, 'brick', 'brick', {spring, segmental, sash: {c: 'frame', w: 0.09, fan: 2}});
    const front = parts.filter(p => p.c === 'frame').flatMap(p => p.ts);
    assert.ok(facingArea(front, -0.07) > 0.08, String(facingArea(front, -0.07)));
  }
});

test('a split opening drawn as parts has the whole window\'s joinery and no jamb at the split', () => {
  const o: OpenOpts = {cols: 2, rows: 2, frame: 'frame', depth: 0.2};
  const front = (cuts: number[]) => {
    const {b, parts} = recorder();
    resetFaces();
    cuts.slice(1).forEach((c, i) => {
      const a = cuts[i], F = face({f: {...f, origin: [a, 0]}, len: c - a}, 0, 4, 'brick'), t0 = Math.max(a, 1), t1 = Math.min(c, 2.4);
      opening(b, F, (t0 + t1) / 2 - a, 1, t1 - t0, 2, cuts.length > 2 ? {...o, part: {ends: [t0 > 1, t1 < 2.4], t: 1.7 - a, w: 1.4}} : o);
    });
    flushFaces(b);
    return {frame: facingArea(parts.filter(p => p.c === 'frame').flatMap(p => p.ts), -0.11), glass: facingArea(parts.filter(p => p.c === 'glass').flatMap(p => p.ts))};
  };
  const whole = front([0, 5]), split = front([0, 2.05, 5]);
  assert.ok(whole.frame > 0.4 && Math.abs(whole.frame - split.frame) < 1e-3, `${whole.frame} ${split.frame}`);
  assert.ok(Math.abs(whole.glass - split.glass) < 1e-6);
});
