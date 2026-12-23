import assert from 'node:assert/strict';
import test from 'node:test';
import {chevronOutline, hexOutline, risesAtBothEnds, type P2} from './hand-block-kit';

test('a stepped wall rises at both ends; a 3DBAG triangle rising from one end does not', () => {
  // Valkenburgerstraat-style step: flat foot 0..10 m, tops at 6 m (left) and 9 m (right)
  assert.equal(risesAtBothEnds([[0, 0], [10, 0], [10, 9], [0, 6]], 0, 10, 0), true);
  // a sloped top over a flat foot, both ends vertical
  assert.equal(risesAtBothEnds([[0, 0], [10, 0], [10, 20.5], [0, 6.1]], 0, 10, 0), true);
  // Westerdok 4 wall 163: foot 9.931 / 9.954 m, apex 20.776 m over the right end only
  assert.equal(risesAtBothEnds([[31.53, 9.931], [31.53, 20.776], [0, 9.954]], 0, 31.53, 9.931), false);
  // a top vertex 4 cm in from the end still counts as that end
  assert.equal(risesAtBothEnds([[0, 0], [10, 0], [9.96, 8], [0.04, 8]], 0, 10, 0), true);
});

// ---- zoned walls (lane hand-blocks-d-20261123) ----------------------------------------------------------------------
import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, sideColours, wallInfo, type BlockOpts, type Front, type Src} from './hand-block-kit';

/** One 12 m x 8 m box on the shell: four rectangular walls, a flat roof. */
function boxSrc(): Src {
  const [x0, x1, z0, z1, h] = [0, 12, 0, 6, 8];
  const wall = (a: number[], b: number[]) => ({type: 'WallSurface', rings: [[[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]]]});
  return {nativeRing: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], surfaces: [
    wall([x0, z0], [x1, z0]), wall([x1, z0], [x1, z1]), wall([x1, z1], [x0, z1]), wall([x0, z1], [x0, z0]),
    {type: 'RoofSurface', rings: [[[x0, h, z0], [x0, h, z1], [x1, h, z1], [x1, h, z0]]]},
  ]} as unknown as Src;
}
/** Records every add as colour + rounded positions, so two runs compare exactly. */
function recorder() {
  const log: string[] = [], perColour = new Map<string, number>();
  const b = new Proxy({}, {get: (_t, k) => (g: {getAttribute?: (n: string) => {array: ArrayLike<number>}}, c: string, ...rest: number[]) => {
    const pos = g?.getAttribute?.('position')?.array;
    log.push(`${String(k)}:${c}:${pos ? Array.from(pos, v => v.toFixed(4)).join(',') : ''}:${rest.join(',')}`);
    if (pos) perColour.set(c, (perColour.get(c) ?? 0) + pos.length / 3);
  }}) as unknown as BuildingTools;
  return {b, log, perColour};
}
const base = (): BlockOpts => ({src: boxSrc(), fronts: [], wall: 'brick', roof: 'slate', ledge: 'concrete', setbackAbove: 99, gridDefaults: {edge: 0.06}});

test('zoned absent and zoned returning null draw the same inferred grid', () => {
  const a = recorder(), n = recorder();
  buildHandBlock(a.b, base());
  buildHandBlock(n.b, {...base(), zoned: () => null});
  assert.ok(a.log.length > 10);
  assert.deepEqual(n.log, a.log);
});

test('roofFor and shellWallFor: absent or undefined draw as before; set, they recolour only shell roofs and shell walls', () => {
  const a = recorder(), u = recorder(), r = recorder();
  buildHandBlock(a.b, base());
  buildHandBlock(u.b, {...base(), shellWallFor: () => undefined});
  assert.deepEqual(u.log, a.log);
  buildHandBlock(r.b, {...base(), roofFor: () => 'red', shellWallFor: () => 'green'});
  assert.equal(r.log.length, a.log.length);
  assert.ok((r.perColour.get('red') ?? 0) > 0 && !a.perColour.has('red'));
  // the box's walls are rebuilt as fronts, not left in the shell: no shell wall to recolour
  assert.equal(r.perColour.get('green') ?? 0, a.perColour.get('green') ?? 0);
});

test('a zone draws its bands and spaces each row evenly along every wall', () => {
  const r = recorder(), seen: number[] = [];
  buildHandBlock(r.b, {...base(), zoned: w => {
    seen.push(+w.len.toFixed(2));
    return {bands: [[0.5, 'greyBrick'], [0.9, 'red'], [99, 'brick']], rows: [{y: [1.5, 3.5], pitch: 3, w: 1.2}]};
  }});
  assert.deepEqual(seen.sort((p, q) => p - q), [6, 6, 12, 12]);
  assert.ok((r.perColour.get('red') ?? 0) > 0, 'the red band is drawn');
  assert.ok((r.perColour.get('greyBrick') ?? 0) > 0, 'the plinth band is drawn');
  // no rows: no glass; with rows: glass in the openings
  const bare = recorder();
  buildHandBlock(bare.b, {...base(), zoned: () => ({bands: [[99, 'brick']], rows: []})});
  assert.equal(bare.perColour.get('glass') ?? 0, 0);
  assert.ok((r.perColour.get('glass') ?? 0) > 0);
});

test('zone wins: absent or empty draws as before; a door is cut first and the row opening it touches is dropped', () => {
  const plain = recorder(), empty = recorder(), door = recorder();
  const z = (wins?: import('./hand-block-kit').Win[]): BlockOpts => ({...base(), zoned: () => ({bands: [[99, 'brick']], rows: [{y: [1.5, 3.5], pitch: 3, w: 1.2}], ...(wins ? {wins} : {})})});
  buildHandBlock(plain.b, z());
  buildHandBlock(empty.b, z([]));
  assert.deepEqual(empty.log, plain.log, 'an empty wins list is no wins');
  // a dark door over the first row opening of every wall (centre 1.5 m on the 6 m walls, 1.5 m on the 12 m walls)
  buildHandBlock(door.b, z([{s: 1.5, w: 1.0, y: [0.05, 3.0], o: {back: 'dark'}}]));
  assert.ok((door.perColour.get('dark') ?? 0) > 0, 'the door is drawn');
  assert.ok((door.perColour.get('glass') ?? 0) < (plain.perColour.get('glass') ?? 0), 'the row window under it is dropped');
});

// ---- zone row backs and heavier bars (lane hand-blocks-e-20261123) --------------------------------------------------
const zoneWith = (row: Partial<import('./hand-block-kit').ZoneRow>): BlockOpts =>
  ({...base(), zoned: () => ({bands: [[99, 'brick']], rows: [{y: [1.5, 3.5], pitch: 3, w: 1.2, ...row}]})});

test('zone row backs cycle per opening; absent backs draw as before', () => {
  const plain = recorder(), same = recorder(), mixed = recorder();
  buildHandBlock(plain.b, zoneWith({}));
  buildHandBlock(same.b, zoneWith({backs: [], o: undefined}));
  assert.deepEqual(same.log, plain.log, 'an empty backs list is no backs');
  buildHandBlock(mixed.b, zoneWith({backs: ['sandstone', 'sandstone', 'glass']}));
  const blind = mixed.perColour.get('sandstone') ?? 0, glass = mixed.perColour.get('glass') ?? 0, glassBefore = plain.perColour.get('glass') ?? 0;
  assert.ok(blind > 0, 'closed blinds are drawn');
  assert.ok(glass > 0 && glass < glassBefore, 'some panes stay glass, fewer than before');
  // two 12 m walls (4 openings: blind, blind, glass, blind) and two 6 m walls (2: blind, blind), counted per wall
  assert.equal(blind / (glassBefore / 12), 10, 'ten of twelve openings closed');
});

test('opening bar width: absent equals 6 cm; a heavier bar changes only the mullions', () => {
  const a = recorder(), six = recorder(), heavy = recorder();
  buildHandBlock(a.b, zoneWith({o: {cols: 3, bars: [0.5]}}));
  buildHandBlock(six.b, zoneWith({o: {cols: 3, bars: [0.5], bar: 0.06}}));
  buildHandBlock(heavy.b, zoneWith({o: {cols: 3, bars: [0.5], bar: 0.1}}));
  assert.deepEqual(six.log, a.log);
  assert.notDeepEqual(heavy.log, a.log);
  assert.equal(heavy.log.length, a.log.length, 'same parts, wider bars');
});

// ---- run grid (lane regrid-modern-20261206) --------------------------------------------------------------------------
/** The 12 m x 6 m box with its 12 m south wall (z = 0) cut into three collinear 3DBAG pieces of 4.3, 3.1 and 4.6 m. */
function splitSrc(): Src {
  const s = boxSrc() as unknown as {surfaces: {type: string; rings: number[][][]}[]; nativeRing: number[][]};
  const h = 8, wall = (a: number, b: number) => ({type: 'WallSurface', rings: [[[a, 0, 0], [b, 0, 0], [b, h, 0], [a, h, 0]]]});
  return {...s, surfaces: [wall(0, 4.3), wall(4.3, 7.4), wall(7.4, 12), ...s.surfaces.slice(1)]} as unknown as Src;
}
/** x of every opening's centre on the z = 0 wall, per row height (rounded), from a recorder log; the two parts of a column split at
 * a seam (glass quads under 0.3 m apart) count as one opening, and only openings of the full 1.5 m grid width are listed. */
function glassXs(log: string[]): Map<number, number[]> {
  const rows = new Map<number, [number, number][]>();
  for (const line of log) {
    const [, c, pos] = line.split(':');
    if (c !== 'glass' || !pos) continue;
    // flushFaces adds a face's glass backs as one geometry: two triangles (18 numbers) per opening
    const v = pos.split(',').map(Number);
    for (let q = 0; q + 18 <= v.length; q += 18) {
      const xs: number[] = [], ys: number[] = [], zs: number[] = [];
      for (let i = q; i < q + 18; i += 3) { xs.push(v[i]); ys.push(v[i + 1]); zs.push(v[i + 2]); }
      if (Math.max(...zs) > 0.5) continue;
      const y = Math.round((Math.min(...ys) + Math.max(...ys)) / 2 * 10) / 10;
      rows.set(y, [...(rows.get(y) ?? []), [Math.min(...xs), Math.max(...xs)]]);
    }
  }
  const out = new Map<number, number[]>();
  for (const [y, spans] of rows) {
    spans.sort((p, q) => p[0] - q[0]);
    const merged: [number, number][] = [];
    for (const sp of spans) { const last = merged[merged.length - 1]; if (last && sp[0] - last[1] < 0.3) last[1] = Math.max(last[1], sp[1]); else merged.push([...sp]); }
    // a column clipped at a seam (its sliver on the other piece left out) is narrower: only full-width openings mark the grid
    out.set(y, merged.filter(([a, b]) => b - a > 1.3).map(([a, b]) => (a + b) / 2));
  }
  return out;
}

test('run grid absent: the inferred grid is unchanged; present: one pitch along a wall cut into pieces', () => {
  const plain = recorder(), again = recorder(), runs = recorder();
  const o: BlockOpts = {...base(), src: splitSrc()};
  buildHandBlock(plain.b, o);
  buildHandBlock(again.b, {...o, runGrid: undefined});
  assert.deepEqual(again.log, plain.log);
  buildHandBlock(runs.b, {...o, runGrid: {bay: 2.7}});
  const before = glassXs(plain.log), after = glassXs(runs.log);
  const gaps = (m: Map<number, number[]>) => [...m.values()].flatMap(xs => xs.slice(1).map((x, i) => +(x - xs[i]).toFixed(3)));
  // per piece: 4.3 m -> one column, 3.1 m -> one, 4.6 m -> one; the gaps between them are not one pitch
  assert.ok(new Set(gaps(before)).size > 1, `per-piece gaps ${gaps(before)}`);
  assert.ok(after.size > 0);
  for (const g of gaps(after)) assert.ok(Math.abs(g / 2.7 - Math.round(g / 2.7)) < 0.01, `run-grid gap ${g} is whole bays`);
  assert.ok(Math.max(...[...after.values()].map(xs => xs.length)) >= 3, 'at least three columns along the 12 m wall');
});

test('wallFor absent draws as before; present colours each unmeasured wall and its shell', () => {
  const a = recorder(), same = recorder(), w = recorder();
  buildHandBlock(a.b, base());
  buildHandBlock(same.b, {...base(), wallFor: () => 'brick'});
  assert.deepEqual(same.log, a.log);
  buildHandBlock(w.b, {...base(), wallFor: g => (g.n[1] < -0.5 ? 'red' : 'brick')});
  // the north wall (outward -z) turns red; the others and every opening stay put
  assert.ok((w.perColour.get('red') ?? 0) > 0 && !a.perColour.has('red'));
  assert.equal(w.log.filter(l => !l.includes(':red:')).length + w.log.filter(l => l.includes(':red:')).length, a.log.length);
});

// De Bazel block kit additions (lane blocks-spaarndam2-20261206, woonblok C), each byte-identical when absent.
import {bazelFront, gablet, LEVELS, PALETTE, plinthBands, shiftLevels, type BazelFront, type Gablet} from './de-bazel-block-kit';
import {mergeCoplanar} from '../pand-reference/union-footprint';

test('shiftLevels lifts every height and the base; stair rows and extra rows can be replaced', () => {
  const L = shiftLevels(LEVELS, 2.7, {stair: [[6.7, 8.25]], extra: [[0.9, 2.4]]});
  assert.deepEqual(L.ground, [3.7, 5.25]);
  assert.equal(L.eavesTop, LEVELS.eavesTop + 2.7);
  assert.equal(L.base, 2.7);
  assert.deepEqual(L.stair, [[6.7, 8.25]]);
  assert.deepEqual(L.extra, [[0.9, 2.4]]);
  assert.deepEqual(shiftLevels(LEVELS, 1).rounds, LEVELS.rounds.map(y => y + 1));
});

test('plinthBands with a base: grey plinth below the lifted footing; absent the bands are unchanged', () => {
  const flat = plinthBands();
  assert.equal(flat[0][0], 0.75);
  const lifted = plinthBands(undefined, shiftLevels(LEVELS, 2));
  assert.deepEqual(lifted.slice(0, 2).map(b => b[0]), [2, 2.75]);
  assert.equal(lifted.length, flat.length + 1);
  assert.deepEqual(plinthBands(undefined, {...LEVELS}), flat);
});

test('bazelFront: per-front levels, sized octagon columns and projecting-balcony bays', () => {
  const F: BazelFront = {tag: 't', a: [0, 0], b: [10, 0], n: [0, 1], bays: [{k: 'r', s: 1, oct: true, wh: [0.68, 0.9]}, {k: 'p', s0: 3, s1: 5}]};
  const wins = bazelFront(F).segs[0].wins;
  const oct = wins.filter(w => w.s === 1);
  assert.equal(oct.length, 4);
  assert.ok(oct.every(w => w.w === 0.68 && Math.abs(w.y[1] - w.y[0] - 0.9) < 1e-9));
  // the p bay: a ground window, a window on the first floor, balcony doors from the slab up on the second and third
  const p = wins.filter(w => w.s === 4);
  assert.equal(p.length, 4);
  assert.equal(p[2].y[0], LEVELS.loggia[1][0] + 0.1);
  const lifted = bazelFront({...F, levels: shiftLevels(LEVELS, 2.7)}).segs[0].wins.filter(w => w.s === 1);
  assert.ok(Math.abs(lifted[0].y[0] - oct[0].y[0] - 2.7) < 1e-9);
  // absent options: the blok A front as before
  const plain: BazelFront = {tag: 'u', a: [0, 0], b: [10, 0], n: [0, 1], bays: [{k: 'r', s: 1}, {k: 'l', s0: 3, s1: 5}]};
  assert.deepEqual(bazelFront(plain), bazelFront({...plain, bays: plain.bays.map(b => ({...b}))}));
  assert.equal(bazelFront(plain).segs[0].wins[0].w, 0.56);
});

test('mergeCoplanar joins two in-plane quad walls across a party line and leaves a kinked pair alone', () => {
  const q = (x0: number, x1: number, z0: number, z1: number, h0 = 15, h1 = 15) => ({type: 'WallSurface', rings: [[[x0, h0, z0], [x0, 0, z0], [x1, 0, z1], [x1, h1, z1]]]});
  const r = mergeCoplanar([q(0, 2.3, 0, 0), q(2.3, 5.7, 0, 0, 15.1, 15.2), {type: 'RoofSurface', rings: [[[0, 15, 0]]]}]);
  assert.equal(r.merged, 1);
  assert.equal(r.surfaces.length, 2);
  const xs = r.surfaces[0].rings[0].map(p => p[0]);
  assert.deepEqual([Math.min(...xs), Math.max(...xs)], [0, 5.7]);
  assert.equal(mergeCoplanar([q(0, 2.3, 0, 0), q(2.3, 5.7, 0, 1.0)]).merged, 0, 'a 17 degree kink is two walls');
  assert.equal(mergeCoplanar([q(0, 2.3, 0, 0), q(2.3, 5.7, 0, 0, 16, 16)]).merged, 0, 'a 1 m step in the roof foot is two walls');
});

test('gablet brick: the front and pedestal take the wall colour, the soffit stays cream; absent all cream as before', () => {
  const draw = (g: Gablet) => {
    const out: {c: unknown; n: number}[] = [];
    const b = {add: (geo: {getAttribute: (k: string) => {count: number}}, c: unknown) => out.push({c, n: geo.getAttribute('position').count})} as unknown as BuildingTools;
    gablet(b, {f: {origin: [0, 0], tangent: [1, 0], n: [0, 1]}, len: 10} as never, g, 12, 0.3);
    return out;
  };
  const g: Gablet = {s: 5, w: 3.2, rise: 1.8, ped: 0.8};
  const plain = draw(g), brick = draw({...g, brick: true});
  assert.equal(plain[0].c, PALETTE.cream);
  assert.equal(brick[0].c, PALETTE.wall);
  assert.equal(brick[1].c, PALETTE.cream);
  // the same triangles in all: only their colours split
  const sum = (o: {n: number}[]) => o.reduce((t, x) => t + x.n, 0);
  assert.equal(sum(brick), sum(plain));
  assert.deepEqual(draw({...g}), plain);
});

test('ownEdge absent or false keeps the coping; true leaves it off the front walls only', () => {
  const front = (ownEdge?: boolean): BlockOpts => ({...base(), fronts: [{tag: 's', a: [12, 0], b: [0, 0], n: [0, -1], segs: [{s: [0, 12], bands: [[99, 'brick']], wins: []}], ...(ownEdge === undefined ? {} : {ownEdge})}]});
  const a = recorder(), f = recorder(), t = recorder();
  buildHandBlock(a.b, front());
  buildHandBlock(f.b, front(false));
  assert.deepEqual(f.log, a.log);
  buildHandBlock(t.b, front(true));
  const ledge = (r: ReturnType<typeof recorder>) => r.log.filter(l => l.includes(':concrete:')).length;
  assert.ok(ledge(a) > ledge(t) && ledge(t) > 0, 'the other walls keep their coping');
  assert.deepEqual(t.log.filter(l => !l.includes(':concrete:')), a.log.filter(l => !l.includes(':concrete:')));
});

test('hexOutline: an elongated hexagon with H/2 tapers, counter-clockwise; a narrow one is a diamond', () => {
  const h = hexOutline(1.4, 0.6);
  assert.equal(h.length, 6);
  assert.deepEqual(h[0], [-0.7, 0]);
  assert.deepEqual(h[3], [0.7, 0]);
  // flat top and bottom between the tapers
  assert.ok(Math.abs(h[1][0] - -0.4) < 1e-9 && h[1][1] === -0.3 && Math.abs(h[2][0] - 0.4) < 1e-9);
  let area = 0;
  for (let i = 0; i < h.length; i++) { const a = h[i], c = h[(i + 1) % h.length]; area += a[0] * c[1] - c[0] * a[1]; }
  assert.ok(area > 0, 'counter-clockwise');
  assert.ok(Math.abs(area / 2 - (1.4 * 0.6 - 0.3 * 0.6)) < 1e-9, 'rectangle less the four corner triangles');
  const d = hexOutline(0.4, 0.6);
  assert.deepEqual([d[1][0], d[2][0]], [0, 0]);
});

// ---- roof colour by surface (lane blocks-gratama-olympia-20261206) ---------------------------------------------------
import {roofSlope} from './hand-block-kit';

test('roofSlope: a flat roof is 0 degrees, a 45-degree plane 45, either winding', () => {
  const flat = {type: 'RoofSurface', rings: [[[0, 8, 0], [0, 8, 6], [12, 8, 6], [12, 8, 0]]]};
  const pitched = {type: 'RoofSurface', rings: [[[0, 8, 0], [12, 8, 0], [12, 11, 3], [0, 11, 3]]]};
  assert.ok(Math.abs(roofSlope(flat)) < 1e-9);
  assert.ok(Math.abs(roofSlope(pitched) - 45) < 1e-9);
  assert.ok(Math.abs(roofSlope({...pitched, rings: [[...pitched.rings[0]].reverse()]}) - 45) < 1e-9);
});

test('roofFor absent draws as before; present colours each roof surface', () => {
  const a = recorder(), c = recorder();
  buildHandBlock(a.b, base());
  buildHandBlock(c.b, {...base(), roofFor: () => 'slate'});
  assert.deepEqual(c.log, a.log);
  const r = recorder();
  buildHandBlock(r.b, {...base(), roofFor: s => (roofSlope(s) > 20 ? 'red' : 'slate')});
  assert.equal(r.perColour.get('red') ?? 0, 0);
  const t = recorder();
  buildHandBlock(t.b, {...base(), roofFor: () => 'red'});
  assert.ok((t.perColour.get('red') ?? 0) > 0);
  assert.equal(t.log.length, a.log.length);
});

import {mansardShell} from './mansard-roof';
test('mansardShell: one roof at one eaves over the upper shards, low roofs kept, plan covered once', () => {
  const box = boxSrc().surfaces as unknown as {type: string; rings: number[][][]}[];
  // a second upper shard at 9.1 m and a low annex roof at 3 m
  const shards = [...box, {type: 'RoofSurface', rings: [[[0, 9.1, 0], [0, 9.1, 3], [6, 9.1, 3], [6, 9.1, 0]]]}, {type: 'RoofSurface', rings: [[[12, 3, 0], [12, 3, 6], [15, 3, 6], [15, 3, 0]]]}];
  const r = mansardShell(shards, shards.map(() => 0), {eaves: 8.5, top: 10, depth: 1.5});
  const walls = r.surfaces.filter(s => s.type === 'WallSurface'), roofs = r.surfaces.filter(s => s.type === 'RoofSurface');
  assert.equal(Math.max(...walls.flatMap(w => w.rings[0].map(p => p[1]))), 8.5);
  assert.ok(roofs.some(s => s.rings[0].every(p => p[1] === 3)), 'the low annex roof stays');
  const upper = roofs.filter(s => s.rings[0].some(p => p[1] > 3));
  const ys = upper.flatMap(s => s.rings[0].map(p => p[1]));
  assert.equal(Math.min(...ys), 8.5);
  assert.equal(Math.max(...ys), 10);
  const planArea = upper.reduce((a, s) => { const [p, q, t] = s.rings[0]; return a + Math.abs((q[0] - p[0]) * (t[2] - p[2]) - (t[0] - p[0]) * (q[2] - p[2])) / 2; }, 0);
  assert.ok(Math.abs(planArea - 72) < 0.01, `plan ${planArea}`);
  assert.equal(r.pands.length, r.surfaces.length);
});

test('mansardShell keep: kept surfaces stay as drawn and out of the plan; absent keep is the old roof', () => {
  const box = boxSrc().surfaces as unknown as {type: string; rings: number[][][]}[];
  // a lower wing beside the block under its own pitched roof (eaves 7.2, ridge 9.9): walls and roof kept
  const wing = [
    {type: 'WallSurface', rings: [[[12, 0, 0], [16, 0, 0], [16, 7.2, 0], [12, 7.2, 0]]]},
    {type: 'RoofSurface', rings: [[[12, 7.2, 0], [16, 7.2, 0], [16, 9.9, 3], [12, 9.9, 3]]]},
    {type: 'RoofSurface', rings: [[[12, 9.9, 3], [16, 9.9, 3], [16, 7.2, 6], [12, 7.2, 6]]]},
  ];
  const all = [...box, ...wing], n = box.length;
  const plain = mansardShell(all, all.map(() => 0), {eaves: 8.5, top: 10, depth: 1.5});
  const same = mansardShell(all, all.map(() => 0), {eaves: 8.5, top: 10, depth: 1.5, keep: () => false});
  assert.deepEqual(same, plain);
  const k = mansardShell(all, all.map((_, i) => i), {eaves: 8.5, top: 10, depth: 1.5, keep: i => i >= n});
  for (const w of wing) assert.ok(k.surfaces.some(s => JSON.stringify(s) === JSON.stringify(w)), 'a kept surface is passed through unchanged');
  assert.deepEqual(k.pands.filter(p => p >= n), [n, n + 1, n + 2]);
  // the mansard covers the block's 72 m2 only (the wing's 24 m2 stay out of the plan)
  const upper = k.surfaces.filter((s, i) => s.type === 'RoofSurface' && k.pands[i] === -1);
  const planArea = upper.reduce((a, s) => { const [p, q, t] = s.rings[0]; return a + Math.abs((q[0] - p[0]) * (t[2] - p[2]) - (t[0] - p[0]) * (q[2] - p[2])) / 2; }, 0);
  assert.ok(Math.abs(planArea - 72) < 0.01, `plan ${planArea}`);
});

test('a chevron-ended light keeps its upright sides however narrow (hexOutline turns it into a diamond)', () => {
  const pts = chevronOutline(0.62, 1.25, 0.3);
  assert.equal(pts.length, 6);
  assert.deepEqual(pts[0], [0, -0.625]);
  assert.deepEqual(pts[3], [0, 0.625]);
  // the side lengths: H - 2c on both sides
  assert.ok(Math.abs((pts[2][1] - pts[1][1]) - 0.65) < 1e-9 && Math.abs((pts[4][1] - pts[5][1]) - 0.65) < 1e-9);
  // counter-clockwise (positive shoelace area): an extruded shape faces out
  const area = pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  assert.ok(area > 0);
  assert.ok(Math.abs(area - (0.62 * 0.65 + 0.62 * 0.3)) < 1e-9);
});

// lane blocks-kuipers-rivieren-20261207: the Kuipers & Ingwersen blocks' court test, piece groups and house modules
import {inCourt, pieceGroups, squareUpperFeet, talmaAxes, veerModule} from './kuipers-ingwersen-builder';

test('inCourt: a point in a 140 m court ringed by houses is in it; past the ring and inside a house it is not', () => {
  const box = (x0: number, z0: number, x1: number, z1: number) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  // a 150 x 30 m ring of four bars round a 140 x 20 m court (the De Pijp courts outran harmoniehof's 80 m rays)
  const ring = [box(0, 0, 150, 5), box(0, 25, 150, 30), box(0, 5, 5, 25), box(145, 5, 150, 25)];
  assert.equal(inCourt(ring, 75, 15), true);
  assert.equal(inCourt(ring, 10, 15), true);
  assert.equal(inCourt(ring, 75, -3), false);
  assert.equal(inCourt(ring, 75, 2), false);
  // an open side: no court
  assert.equal(inCourt(ring.slice(0, 3), 75, 15), false);
});

test('pieceGroups merges touching pieces of one kind and keeps the order', () => {
  assert.deepEqual(pieceGroups([{p: 8, q: 16, k: 'raised'}, {p: 0, q: 8, k: 'raised'}, {p: 16.1, q: 24, k: 'three'}, {p: 24, q: 30, k: 'three'}, {p: 31, q: 35, k: 'three'}]),
    [{p: 0, q: 16, k: 'raised'}, {p: 16.1, q: 30, k: 'three'}, {p: 31, q: 35, k: 'three'}]);
  assert.deepEqual(pieceGroups([]), []);
});

test('veerModule: a 12 m house is wide / narrow / portiek / narrow / wide; a short wall takes wide lights only', () => {
  const m = veerModule(10, 22);
  assert.equal(m.porch, 16);
  assert.deepEqual(m.narrow, [14.25, 17.75]);
  assert.deepEqual(m.wide, [12, 20]);
  const s = veerModule(0, 5);
  assert.equal(s.porch, null);
  assert.equal(s.narrow.length, 0);
  assert.equal(s.wide.length, 2);
  assert.deepEqual(veerModule(0, 2), {porch: null, narrow: [], wide: []});
});

test('talmaAxes centres a 3.8 m pitch on the span, 1.6 m clear of its ends', () => {
  assert.deepEqual(talmaAxes(0, 12).map(v => +v.toFixed(6)), [2.2, 6, 9.8]);
  assert.deepEqual(talmaAxes(0, 3), []);
  const a = talmaAxes(0, 4);
  assert.equal(a.length, 1);
  assert.equal(a[0], 2);
});

test('squareUpperFeet squares a mansard wall\'s sloped foot and leaves ground walls and roofs alone', () => {
  const mansard = {type: 'WallSurface', rings: [[[44.66, 15.41, 10.66], [44.66, 9.15, 10.66], [52.12, 9.47, 9.65], [52.12, 15.46, 9.65]]]};
  const ground = {type: 'WallSurface', rings: [[[0, 0.2, 0], [0, 9, 0], [5, 9, 0], [5, 0, 0]]]};
  const roof = {type: 'RoofSurface', rings: [[[0, 9.2, 0], [5, 9.6, 0], [5, 9.6, 3]]]};
  const [m, g, r] = squareUpperFeet([mansard, ground, roof]);
  assert.deepEqual(m.rings[0].map(p => p[1]), [15.41, 9.15, 9.15, 15.46]);
  assert.equal(g, ground);
  assert.equal(r, roof);
  // already square: the same object back
  const sq = {type: 'WallSurface', rings: [[[0, 9.1, 0], [0, 15, 0], [5, 15, 0], [5, 9.1, 0]]]};
  assert.equal(squareUpperFeet([sq])[0], sq);
});

test('cantedBayOn: a window row\'s `out` moves only the facet windows; absent it draws as before', async () => {
  const {cantedBayOn} = await import('./canted-bay-kit');
  const F = {origin: [0, 0] as P2, tangent: [1, 0] as P2, n: [0, -1] as P2};
  const draw = (out?: number) => {
    const r = recorder();
    cantedBayOn(r.b, F as never, {plan: {t: 5, base: 2.6, front: 1.8, out: 0.5}, body: [3, 9], windows: [{y0: 4, y1: 5.5, cols: 3, rows: 1, margin: 0.2, ...(out !== undefined ? {out} : {})}], colours: {wall: 'brick', trim: 'white', glass: 'glass', frame: 'frame'}});
    return r.log;
  };
  const a = draw(), z = draw(0), m = draw(0.02);
  assert.deepEqual(z, a);
  assert.equal(m.length, a.length);
  assert.ok(m.some((l, i) => l !== a[i]));
  assert.deepEqual(m.filter(l => l.includes(':brick:')), a.filter(l => l.includes(':brick:')));
});

// lane blocks-epen-bertelman-20261207: the flats builder's isCourt, the union-hole court test and the portiek layout
test('courtOf: a point in the hole of a ring block is court; a point outside, or in a notch of the outer edge, is not', async () => {
  const {courtOf} = await import('./epen-bertelman-builder');
  // four 10 m deep wings round a 100 m court (wider than enclosed's 80 m rays)
  const box = (x0: number, z0: number, x1: number, z1: number) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const rings = [box(0, 0, 120, 10), box(0, 110, 120, 120), box(0, 10, 10, 110), box(110, 10, 120, 110)];
  const court = courtOf(rings);
  assert.equal(court(105, 60), true);
  assert.equal(court(60, 60), true);
  assert.equal(court(125, 60), false);
  assert.equal(court(60, -2), false);
  assert.equal(court(5, 60), false);   // inside a member
  const {enclosed} = await import('./harmoniehof-builder');
  assert.equal(enclosed(rings, 105, 60), false);   // why: the westward ray stops 80 m short of the far wing
});

test('portiekLayout: a door pair astride each interior seam, one middle door on a short seamless run, windows clear of the doors', async () => {
  const {portiekLayout, PAIR} = await import('./epen-bertelman-builder');
  const a = portiekLayout({len: 12.4}, [3.1]);
  assert.deepEqual(a.doors.map(v => +v.toFixed(2)), [3.1 - PAIR / 2, 3.1 + PAIR / 2].map(v => +v.toFixed(2)));
  for (const c of a.cols) if (!a.doors.includes(c)) assert.ok(a.doors.every(d => Math.abs(c - d) >= 1.6));
  assert.deepEqual(portiekLayout({len: 6.6}, []).doors, [3.3]);
  assert.deepEqual(portiekLayout({len: 9}, []).doors, []);
  assert.deepEqual(portiekLayout({len: 4.5}, [1.6]).doors, []);   // a pair that does not fit stays out
  assert.equal(portiekLayout({len: 1.6}, []).cols.length, 1);      // a bay facet takes one window
});

test('flats builder isCourt: absent, the runs are those of the default court test', async () => {
  const {outerRuns} = await import('./harmoniehof-builder');
  const src = {nativeRings: [[[0, 0], [10, 0], [10, 8], [0, 8]]], surfaces: [{type: 'WallSurface', rings: [[[0, 0, 0], [10, 0, 0], [10, 12, 0], [0, 12, 0]]]}]};
  assert.equal(outerRuns(src as never).length, 1);
  assert.equal(outerRuns(src as never, undefined).length, 1);
  assert.equal(outerRuns(src as never, () => true).length, 0);
});

// ---- strip dormer (lane blocks-gulden-aurikel-20261207) -------------------------------------------------------------
import {stripDormer} from './hand-block-kit';
import {flushFaces as flushStripFaces, resetFaces as resetStripFaces} from './modern-front-kit';

test('stripDormer: a boarded front behind the wall with set-in lights, cheeks back into the roof, a cap over all', () => {
  const {b, log} = recorder();
  const F = {f: {origin: [0, 0] as P2, tangent: [1, 0] as P2, n: [0, 1] as P2}, len: 10};
  resetStripFaces();
  stripDormer(b, F, {t0: 1, t1: 9, y0: 6.5, y1: 8.4, out: -1.6, depth: 2.4, wall: 'concrete', cap: 'slate',
    lights: [{s: 3, w: 2.5, y: [7.0, 8.1], o: {cols: 3}}, {s: 7, w: 2.5, y: [7.0, 8.1], o: {cols: 3}}]});
  flushStripFaces(b);
  const pts = (c: string) => log.filter(l => l.split(':')[1] === c).flatMap(l => l.split(':')[2].split(',').filter(Boolean).map(Number));
  const xyz = (a: number[]) => Array.from({length: a.length / 3}, (_, k) => [a[3 * k], a[3 * k + 1], a[3 * k + 2]]);
  const wall = xyz(pts('concrete')), cap = xyz(pts('slate')), glass = xyz(pts('glass'));
  // the boarded front and cheeks: between t0 and t1, y0 to y1, from the front plane back `depth` into the roof
  assert.ok(wall.every(([x, y, z]) => x >= 1 - 1e-6 && x <= 9 + 1e-6 && y >= 6.5 - 1e-6 && y <= 8.4 + 1e-6 && z <= -1.6 + 1e-6 && z >= -4.0 - 1e-6));
  assert.ok(wall.some(([, , z]) => Math.abs(z + 4.0) < 1e-6), 'cheeks reach the back');
  // the cap overhangs the front by 12 cm and the cheeks by 8 cm, 12 cm thick
  assert.equal(Math.max(...cap.map(p => p[2])).toFixed(3), '-1.480');
  assert.equal(Math.min(...cap.map(p => p[0])).toFixed(3), '0.920');
  assert.equal(Math.max(...cap.map(p => p[1])).toFixed(3), '8.520');
  // the lights are set in behind the front, inside their openings
  assert.ok(glass.length > 0 && glass.every(([x, y, z]) => z < -1.6 - 0.05 && y >= 7.0 - 1e-6 && y <= 8.1 + 1e-6 && ((x >= 1.75 && x <= 4.25) || (x >= 5.75 && x <= 8.25))));
});

// lane blocks-epen-bertelman2-20261207: Van Epen's 1926 Bertelmanplein block (door groups at the party lines) and the arch head
test('layout1926: a door pair either side of each interior seam, one wide window per house clear of the groups, a seamless run on the 2.9 m grid', async () => {
  const {layout1926, DOOR_HALF} = await import('./epen-bertelman-builder');
  const a = layout1926({len: 20}, [6.6, 13.3]);
  assert.deepEqual(a.doors.map(v => +v.toFixed(2)), [6.6 - DOOR_HALF, 6.6 + DOOR_HALF, 13.3 - DOOR_HALF, 13.3 + DOOR_HALF].map(v => +v.toFixed(2)));
  for (const d of a.doors) assert.ok(Math.min(...[6.6, 13.3].map(v => Math.abs(d - v))) - 0.85 / 2 >= 0.12);   // each door on one piece
  const wins = a.cols.filter(c => !a.doors.includes(c));
  assert.equal(wins.length, 3);
  for (const c of wins) assert.ok(a.doors.every(d => Math.abs(c - d) >= 1.95 / 2 + 0.85 / 2 + 0.3));
  assert.equal(layout1926({len: 18}, [6, 12]).cols.length, 7);           // a 6 m house keeps its window
  assert.deepEqual(layout1926({len: 4}, [3.0]).doors, []);              // a pair that does not fit the run stays out
  assert.equal(layout1926({len: 2.2}, []).cols.length, 1);
  assert.equal(layout1926({len: 8.6}, []).cols.length, 3);
});

test('grounded: a ground surface over y = 0 comes down to it; walls and lower grounds are untouched', async () => {
  const {grounded} = await import('./epen-bertelman-builder');
  const src = {surfaces: [
    {type: 'GroundSurface', rings: [[[0, 1.06, 0], [1, 1.06, 0], [1, 1.06, 1]]]},
    {type: 'GroundSurface', rings: [[[0, -0.2, 0], [1, -0.2, 0], [1, -0.2, 1]]]},
    {type: 'WallSurface', rings: [[[0, 0, 0], [1, 0, 0], [1, 9, 0], [0, 9, 0]]]},
  ]};
  const g = grounded(src);
  assert.ok(g.surfaces[0].rings[0].every(p => p[1] === 0));
  assert.deepEqual(g.surfaces.slice(1), src.surfaces.slice(1));
});

test('halfRing: a closed half-annulus on its diameter, within its outer radius', async () => {
  const {halfRing} = await import('./epen-bertelman-builder');
  const g = halfRing(0.9, 1.15, 0.04);
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  assert.ok(Math.abs(bb.min.y) < 1e-6 && Math.abs(bb.max.y - 1.15) < 1e-6);
  assert.ok(Math.abs(bb.max.x - 1.15) < 1e-6 && Math.abs(bb.min.x + 1.15) < 1e-6);
  assert.ok(Math.abs(bb.max.z - 0.04) < 1e-6);
});

test('mergeGableHalves joins two gable halves at their apex into one pentagon and leaves other walls alone', async () => {
  const {mergeGableHalves} = await import('./hand-block-kit');
  // a gable 4.4 m wide on the line z = 0, facing +z: halves rising from 13.5 m at the sides to 16.5 m at x = 2.2
  const left = {type: 'WallSurface', rings: [[[0, 0, 0], [2.2, 0, 0], [2.2, 16.5, 0], [0, 13.5, 0]]]};
  const right = {type: 'WallSurface', rings: [[[2.2, 0, 0], [4.4, 0, 0], [4.4, 13.5, 0], [2.2, 16.5, 0]]]};
  const flat = {type: 'WallSurface', rings: [[[4.4, 0, 0], [6.4, 0, 0], [6.4, 13, 0], [4.4, 13, 0]]]};
  const roof = {type: 'RoofSurface', rings: [[[0, 13.5, 0], [4.4, 13.5, 0], [4.4, 13.5, -5], [0, 13.5, -5]]]};
  const r = mergeGableHalves([left, right, flat, roof] as never, [0, 0, 1, 0]);
  assert.equal(r.merged, 1);
  assert.equal(r.surfaces.length, 3);
  assert.deepEqual(r.pands, [0, 1, 0]);
  const ring = (r.surfaces[0] as {rings: number[][][]}).rings[0];
  assert.equal(ring.length, 5);
  assert.deepEqual(ring.map(p => p[1]).sort((a, b) => a - b), [0, 0, 13.5, 13.5, 16.5]);
  // the joined wall keeps the left half's winding (outward normal +z)
  let nz = 0;
  for (let k = 0; k < ring.length; k++) { const a = ring[k], c = ring[(k + 1) % ring.length]; nz += (a[0] - c[0]) * (a[1] + c[1]); }
  let nz0 = 0;
  const l0 = left.rings[0];
  for (let k = 0; k < 4; k++) { const a = l0[k], c = l0[(k + 1) % 4]; nz0 += (a[0] - c[0]) * (a[1] + c[1]); }
  assert.ok(nz * nz0 > 0);
  // two flat-topped walls side by side are not a gable: unchanged
  const none = mergeGableHalves([flat, {type: 'WallSurface', rings: [[[6.4, 0, 0], [8.4, 0, 0], [8.4, 13, 0], [6.4, 13, 0]]]}] as never);
  assert.equal(none.merged, 0);
  assert.equal(none.pands, undefined);
});

// ---- Aurikelstraat house module variants (lane blocks-gulden-nigelle-20261207) -----------------------------------------
import {houseModule} from './gulden-aurikel-builder';

test('houseModule upPair: each wide upstairs light becomes two 1.1 m single lights 1.6 m apart; absent unchanged', () => {
  const plain = houseModule(10, 18.5, 6.4, false), off = houseModule(10, 18.5, 6.4, false, false), pair = houseModule(10, 18.5, 6.4, true, true);
  assert.deepEqual(off, plain);
  const upper = (ws: typeof plain) => ws.filter(w => w.y[0] > 3);
  assert.equal(upper(plain).length, 2);
  assert.ok(upper(plain).every(w => w.w === 2.3));
  const up = upper(pair).sort((a, b) => a.s - b.s);
  assert.equal(up.length, 4);
  assert.ok(up.every(w => w.w === 1.1 && w.o?.cols === 1));
  assert.ok(Math.abs(up[1].s - up[0].s - 1.6) < 1e-9 && Math.abs(up[3].s - up[2].s - 1.6) < 1e-9);
  // the ground storey is the mirrored module either way
  assert.deepEqual(pair.filter(w => w.y[0] <= 3).map(w => w.s), houseModule(10, 18.5, 6.4, true).filter(w => w.y[0] <= 3).map(w => w.s));
});

// ---- glazing bar colour (lane blocks-leliman-tugela-20261207) -----------------------------------------------------------
import {face, opening} from './modern-front-kit';

test('opening barCol: absent or equal to the frame draws as before; set, only the glazing bars change colour', () => {
  const F = {f: {origin: [0, 0] as [number, number], tangent: [1, 0] as [number, number], n: [0, 1] as [number, number]}, len: 6};
  const draw = (o: Parameters<typeof opening>[6]) => { const r = recorder(); opening(r.b, face(F, 0, 4, 'brick'), 3, 1, 1.8, 2, o); return r; };
  const o = {frame: 'ochre', cols: 2, bars: [1.4], edge: 0.1} as const;
  const a = draw(o), same = draw({...o, barCol: 'ochre'}), w = draw({...o, barCol: 'frame'});
  assert.deepEqual(same.log, a.log);
  assert.equal(w.log.length, a.log.length);
  // four frame strips stay ochre; the mullion and the transom turn white
  assert.equal(w.log.filter(l => l.includes(':frame:')).length, 2);
  assert.equal(w.log.filter(l => l.includes(':ochre:')).length, 4);
});

// ---- the flats builder's column / doorAt / copingTop, the 1921 Hart complex layout (lane blocks-epen-lippits-hart-20261207) ----
test('flats build: column and doorAt returning undefined and copingTop 0.02 draw exactly as absent; set, they change the draw', async () => {
  const {build, FLATS_STYLES} = await import('./harmoniehof-flats-builder');
  const src = (await import('./harmoniehof-west-footprints.json', {with: {type: 'json'}})).default as never;
  const a = recorder(), u = recorder(), c = recorder();
  build(a.b, src, FLATS_STYLES.west);
  build(u.b, src, {...FLATS_STYLES.west, column: () => undefined, doorAt: () => undefined, copingTop: 0.02});
  assert.ok(a.log.length > 100);
  assert.deepEqual(u.log, a.log);
  build(c.b, src, {...FLATS_STYLES.west, column: () => ({cols: 1, upper: false}), doorAt: () => ({w: 1.0, cols: 1, back: 'red', y: [0.05, 2.6]}), copingTop: 0.07});
  assert.notDeepEqual(c.log, a.log);
  assert.ok((c.perColour.get('glass') ?? 0) < (a.perColour.get('glass') ?? 0), 'upper: false leaves the upper storeys out');
});

test('fillCols: centred columns on the pitch, none when the span is narrower than a window', async () => {
  const {fillCols} = await import('./epen-bertelman-builder');
  assert.deepEqual(fillCols(0, 10, 1.75, 2.6).map(v => +v.toFixed(2)), [1.1, 3.7, 6.3, 8.9]);
  assert.deepEqual(fillCols(2, 3.5, 1.75, 2.6), []);
  assert.deepEqual(fillCols(0, 1.75, 1.75, 2.6), [0.875]);
});

test('hartLayout: Roelof Hartstraat stairs at the measured x, the older house, a recess front from its table, the court wedge', async () => {
  const {hartLayout, hartCourt} = await import('./epen-bertelman-builder');
  // a Roelof Hartstraat front (faces N) from x = 0 to 30: stairs at x 11.2 and 27.8, three-light windows clear of them
  const r = hartLayout({a: [0, -30], b: [30, -30], n: [0, -1], len: 30}, []);
  assert.deepEqual(r.doors.map(v => +v.toFixed(2)), [11.2, 27.8]);
  for (const c of r.cols) if (!r.doors.includes(c)) assert.ok(r.doors.every(d => Math.abs(c - d) >= 1.0));
  assert.ok(r.doors.every(d => r.kinds.get(Math.round(d * 100))?.kind === 'roelof'));
  // the older house west of x = -14.3: paired sashes only, no doors
  const o = hartLayout({a: [-28, -28], b: [-16, -28], n: [0, -1], len: 12}, []);
  assert.equal(o.old, true); assert.equal(o.doors.length, 0);
  // a recess front on the Terborgstraat (faces S): two four-light windows 2.4 m from each end
  const ux = Math.cos(17 * Math.PI / 180), uz = -Math.sin(17 * Math.PI / 180), half = 3.5;
  const re = hartLayout({a: [-8.6 + ux * half, 17.7 + uz * half], b: [-8.6 - ux * half, 17.7 - uz * half], n: [-uz, ux], len: 7}, []);
  assert.deepEqual(re.cols.map(v => +v.toFixed(2)), [2.4, 4.6]);
  assert.equal(re.doors.length, 0);
  // the court: a point in the garden wedge is court, a point in the street south of the Terborgstraat row is not
  const court = hartCourt([[[500, 500], [510, 500], [510, 510], [500, 510]]]);
  assert.equal(court(-40, -15), true);
  assert.equal(court(-40, 30), false);
});

// ---- the flats builder's runWins / bandsFor / riserZone / setbackAbove (lane blocks-peters-amstelveenseweg-20261207) ----
test('flats build: runWins [], bandsFor undefined, riserZone null and setbackAbove 99 draw exactly as absent; set, they change the draw', async () => {
  const {build, FLATS_STYLES} = await import('./harmoniehof-flats-builder');
  const src = (await import('./harmoniehof-west-footprints.json', {with: {type: 'json'}})).default as never;
  const a = recorder(), u = recorder();
  build(a.b, src, FLATS_STYLES.west);
  build(u.b, src, {...FLATS_STYLES.west, runWins: () => [], bandsFor: () => undefined, riserZone: () => null, setbackAbove: 99});
  assert.ok(a.log.length > 100);
  assert.deepEqual(u.log, a.log);
  // an extra light per run and a cream band from 10 to 12 m: more glass, cream walls
  const w = recorder();
  build(w.b, src, {...FLATS_STYLES.west, runWins: e => [{s: e.len / 2, w: 0.5, y: [3.0, 3.6]}], bandsFor: () => [[0.1, 'greyBrick'], [10, 'brick'], [12, 'stone'], [99, 'brick']]});
  assert.notDeepEqual(w.log, a.log);
  assert.ok((w.perColour.get('stone') ?? 0) > (a.perColour.get('stone') ?? 0), 'the band colours the walls between 10 and 12 m');
  // a riser zone on every tall wall takes over the court grid: its rows draw instead of the garden's
  const z = recorder();
  build(z.b, src, {...FLATS_STYLES.west, riserZone: g => (g.yt - g.yb > 6 ? {bands: [[99, 'brick']], rows: [{y: [g.yb + 1, g.yb + 1.4], pitch: 1.0, w: 0.4}]} : null)});
  assert.notDeepEqual(z.log, a.log);
});

import {stripDormer} from './hand-block-kit';
import {flushFaces, resetFaces} from './modern-front-kit';
test('stripDormer cheek: absent draws as before; set, only the two cheeks change colour', () => {
  const F = {f: {origin: [0, 0] as P2, tangent: [1, 0] as P2, n: [0, 1] as P2}, len: 10};
  const d = {t0: 2, t1: 4, y0: 7, y1: 8.5, out: -0.9, depth: 1.8, wall: 'stone' as const, cap: 'stone' as const, lights: [{s: 3, w: 1.2, y: [7.3, 8.3] as [number, number]}]};
  const run = (cheek?: 'green') => { const r = recorder(); resetFaces(); stripDormer(r.b, F, cheek ? {...d, cheek} : d); flushFaces(r.b); return r; };
  const a = run(), u = run(), g = run('green');
  assert.deepEqual(u.log, a.log);
  assert.equal(g.log.length, a.log.length);
  const diff = g.log.filter((l, i) => l !== a.log[i]);
  assert.equal(diff.length, 1, 'one draw call holds both cheeks');
  assert.ok(diff[0].includes(':green:'));
});

import {orielFacetBands, orielFacetLedges, orielFacetWins, type OrielFacetStack} from './hand-block-kit';
test('orielFacetStack: stone zones round each storey window over a stone base, spandrels between, ledges at head and foot', () => {
  const st: OrielFacetStack = {wins: [[1.0, 2.6], [3.95, 5.72], [6.9, 8.7]], pad: [0.12, 0.12], zone: 'stone', field: 'brick', base: [[2.7, 'stone']], pier: 0.2, ledge: {h: 0.1, d: 0.05}};
  const bands = orielFacetBands(st);
  // the ground window's zone starts inside the stone base and extends it to its own head (2.72 m)
  assert.deepEqual(bands.map(([y, c]) => [Math.round(y * 100) / 100, c]), [[2.72, 'stone'], [3.83, 'brick'], [5.84, 'stone'], [6.78, 'brick'], [8.82, 'stone'], [99, 'brick']]);
  for (let k = 1; k < bands.length; k++) assert.ok(bands[k][0] > bands[k - 1][0], 'bands rise');
  // every window lies inside a zone band, clear of its edges
  const zoneOf = (y: number) => bands.find(([top]) => top > y)![1];
  for (const [y0, y1] of st.wins) { assert.equal(zoneOf(y0 + 0.01), 'stone'); assert.equal(zoneOf(y1 - 0.01), 'stone'); }
  // the window fills the facet but for the piers; a cheek too narrow for a 25 cm light gets none
  const front = orielFacetWins(1.9, st, () => ({cols: 1}));
  assert.equal(front.length, 3);
  assert.ok(Math.abs(front[0].w - 1.5) < 1e-9 && Math.abs(front[0].s - 0.95) < 1e-9);
  assert.equal(orielFacetWins(0.6, st, () => ({})).length, 0);
  // ledges: no foot ledge under the zone inside the base; head and foot for the others (5 boxes, 5 + 1 polys each)
  const F = {f: {origin: [0, 0] as P2, tangent: [1, 0] as P2, n: [0, 1] as P2}, len: 1.9};
  const r = recorder(); orielFacetLedges(r.b, F, st);
  const none = recorder(); orielFacetLedges(none.b, F, {...st, ledge: undefined});
  assert.equal(none.log.length, 0);
  assert.equal(r.log.length, 2 * 5);
  assert.ok(r.log.every(l => l.includes(':stone:')));
});

// harmoniehof-flats-builder's Style.frontClear (Dunnebier Geuzenhof, 2026-12-08): a shell wall 5 cm proud of its run blocks the
// run's windows at the default 3 cm and not at a 10 cm clearance; absent keeps the default.
import {inFront} from './harmoniehof-flats-builder';
test('inFront: a wall 5 cm proud blocks at the default clearance only', () => {
  const wall = (d: number) => ({type: 'WallSurface', rings: [[[d, 15, 0], [d, 0, 0], [d, 0, 10], [d, 15, 10]]]});
  const src = {surfaces: [wall(0.05)], nativeRings: [], facadeRings: [], surfacePand: [0]} as unknown as Parameters<typeof inFront>[0];
  const e = {a: [0, 10], b: [0, 0], n: [1, 0], len: 10} as unknown as Parameters<typeof inFront>[1];
  const w = {s: 5, w: 1.2, y: [5, 7]} as unknown as Parameters<typeof inFront>[2];
  assert.equal(inFront(src, e, w), true);
  assert.equal(inFront(src, e, w, undefined), true);
  assert.equal(inFront(src, e, w, 0.1), false);
  const flush = {...src, surfaces: [wall(0.01)]} as typeof src;
  assert.equal(inFront(flush, e, w), false);
});

// Lane gap-hoofdweg-20261208: Versteeg's head gateways as open passages. passageTo finds the parallel court line behind a front
// across the gate, the depth to it and the gate's centre along it; a line too short for the 9.3 m mouth, or not parallel, is no
// passage (the gate stays a recess).
import {passageTo} from './versteeg-bourbon-builder';
test('passageTo: the court wall behind a gateway, its depth and the mouth centre; none when it cannot hold the mouth', () => {
  // a front along +x (normalOf points it to +z, so behind is -z); a court line 10 m behind, running the other way
  const a: [number, number] = [0, 0], b: [number, number] = [30, 0];
  const p = passageTo(a, b, 12, [[[30, -10], [0, -10]]]);
  assert.ok(p);
  assert.equal(+p!.depth.toFixed(6), 10);
  assert.equal(+p!.at.toFixed(6), 18);
  assert.equal(passageTo(a, b, 12, [[[20, -10], [10, -10]]]), null);      // 10 m line: the 9.3 m mouth does not fit round the gate
  assert.equal(passageTo(a, b, 12, [[[12, -2], [12, -25]]]), null);       // a crossing line
  assert.equal(passageTo(a, b, 12, []), null);
});

// Same lane: the Kramer stair strip's proud edge rises from a console curling out of the wall at the first-floor sills.
import {STAIR_EDGE} from './hoofdweg-kramer-builder';
test('STAIR_EDGE: the console sits under the edge foot and the rounding fits the edge', () => {
  assert.ok(STAIR_EDGE.foot - STAIR_EDGE.curl > 3.3, 'console clear of the portiek canopy (3.3 m)');
  assert.ok(2 * STAIR_EDGE.r < STAIR_EDGE.w && STAIR_EDGE.r < STAIR_EDGE.d);
});

import {clipAbove as zaanClip, inZaanhofCourt, joinGateFront, zaanModule} from './kuipers-zaanhof-builder';
test('zaanModule: a 14.6 m Zaanstraat house mirrors its openings on the portiek axis; a narrow house drops the outer quarter', () => {
  const m = zaanModule(0, 14.6, ['pair', 'three']);
  assert.equal(m.c, 7.3);
  const off = (row: number) => m.wins.filter(w => w.row === row && !w.door).map(w => +(w.s - m.c).toFixed(2)).sort((a, b) => a - b);
  // ground: a light either side of the portiek at 1.95 m, the left quarter a pair, the right one three-light window
  assert.deepEqual(off(0).filter(x => Math.abs(x) < 2), [-1.95, 1.95]);
  assert.equal(m.wins.filter(w => w.row === 0 && w.cols === 3).length, 1);
  assert.equal(m.wins.filter(w => w.door).length, 2);
  for (const w of m.wins) assert.ok(w.s - w.w / 2 > 0.3 && w.s + w.w / 2 < 14.3, 'every opening clear of the house ends');
  assert.equal(zaanModule(0, 9, ['pair', 'pair']).wins.filter(w => Math.abs(w.s - 4.5) > 3.6).length, 0);
});
test('joinGateFront: five gate pieces a few cm apart become one rectangle to their lowest top, the parts above kept', () => {
  const q = (x0: number, x1: number, z: number, top: number) => ({type: 'WallSurface', rings: [[[x0, 0, z], [x1, 0, z], [x1, top, z], [x0, top, z]]]});
  const surfs = [q(-3, -1.8, 0, 14.4), q(-1.8, -0.5, 0.02, 14.4), q(-0.5, 1.2, -0.01, 10.8), q(1.2, 2.3, 0.03, 14.4), q(2.3, 3, 0, 14.8), q(3.5, 9, 0, 12.2)];
  const r = joinGateFront(surfs, [0, 0, 0, 0, 0, 0], 0, [0, 0], [0, -1]);
  const low = r.surfaces.filter(s => Math.min(...s.rings[0].map(p => p[1])) === 0);
  assert.equal(low.length, 2, 'the joined rectangle and the untouched wall past the gate');
  const j = low.find(s => s.rings[0].some(p => p[0] === -3))!;
  assert.equal(Math.max(...j.rings[0].map(p => p[1])), 10.8);
  assert.deepEqual([Math.min(...j.rings[0].map(p => p[0])), Math.max(...j.rings[0].map(p => p[0]))], [-3, 3]);
  assert.equal(r.surfaces.length, 1 + 1 + 4, 'four pieces stand on above 10.8 m');
  assert.deepEqual(zaanClip([[0, 0, 0], [2, 0, 0], [2, 4, 0], [0, 4, 0]], 1).map(p => p[1]).sort(), [1, 1, 4, 4]);
});
test('inZaanhofCourt: the gardens are court; the Zaanstraat and the Spaarndammerdijk are not', () => {
  assert.equal(inZaanhofCourt(0, 0), true);
  assert.equal(inZaanhofCourt(-45, 0), false);
  assert.equal(inZaanhofCourt(20, -75), false);
  assert.equal(inZaanhofCourt(-41, -50), false, 'the Zaanstraat in front of Zaanstraat 382-389, at the dike');
  assert.equal(inZaanhofCourt(-20, -50), true);
  assert.equal(inZaanhofCourt(80, -50), false);
});

// ---- pointed-arch heads (lane gap-fronts3-20261208, Roodenburgh's portieken) ----------------------------------------
import {pointedArc, pointedHead} from './hand-block-kit';

test('pointedArc: two arcs from the springs meeting at the apex on the axis, symmetric, rising monotonically', () => {
  const {left, right} = pointedArc(2.5, 1.1, 2.75, 6);
  assert.equal(left.length, 7);
  assert.deepEqual(left[0].map(v => +v.toFixed(6)), [-1.25, 1.1]);
  assert.deepEqual(right[6].map(v => +v.toFixed(6)), [1.25, 1.1]);
  assert.deepEqual(left[6].map(v => +v.toFixed(6)), [0, 2.75]);
  for (let i = 1; i < left.length; i++) assert.ok(left[i][1] > left[i - 1][1] && left[i][0] > left[i - 1][0]);
  for (const [k, p] of left.entries()) assert.ok(Math.abs(p[0] + right[6 - k][0]) < 1e-9 && Math.abs(p[1] - right[6 - k][1]) < 1e-9);
  // the arc bulges out of the chord from foot to apex (a pointed arch, not a gable)
  const mid = left[3], chordY = 1.1 + (mid[0] + 1.25) / 1.25 * 1.65;
  assert.ok(mid[1] > chordY + 0.05);
  // a drop arch (rise under w/2) still meets on the axis; an extrados (grow) springs outside the opening
  assert.ok(Math.abs(pointedArc(3, 0, 1.2).left[6][0]) < 1e-9);
  const ext = pointedArc(2.5, 1.1, 2.75, 6, 0.25);
  assert.ok(Math.abs(ext.left[0][0] + 1.5) < 1e-9 && ext.left[6][1] > 2.75 + 0.25);
});

test('pointedHead: spandrels face out, the soffit faces down into the opening, the ring stands proud', () => {
  const adds: {c: string; p: number[]}[] = [];
  const b = {add: (g: {getAttribute: (n: string) => {array: ArrayLike<number>}}, c: string) => adds.push({c, p: Array.from(g.getAttribute('position').array)})} as unknown as BuildingTools;
  // frame: t along +x, y up, wall normal +z
  const F = {f: {origin: [0, 0] as P2, tangent: [1, 0] as P2, n: [0, 1] as P2}, len: 10};
  pointedHead(b, F, 5, 2.5, 1.1, 2.75, 1.1, 'brick', 'stone', {spring: 1.1, ring: {th: 0.25, out: 0.06, c: 'ochre'}});
  const normals = (p: number[]) => { const out: number[][] = []; for (let i = 0; i < p.length; i += 9) {
    const u = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], v = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]];
    out.push([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); } return out; };
  const [spandrel, soffit, ring] = adds;
  assert.deepEqual(adds.map(a => a.c), ['brick', 'stone', 'ochre']);
  assert.ok(normals(spandrel.p).every(n => n[2] > 0), 'spandrels face out of the wall');
  // the spandrels fill between the arch and the opening's top corners only: nothing below the spring
  for (let i = 1; i < spandrel.p.length; i += 3) assert.ok(spandrel.p[i] >= 1.1 - 1e-5 && spandrel.p[i] <= 2.75 + 1e-5);
  assert.ok(normals(soffit.p).every(n => n[1] < 1e-9), 'the soffit faces down');
  for (let i = 2; i < soffit.p.length; i += 3) assert.ok(soffit.p[i] <= 0.002 + 1e-5 && soffit.p[i] >= -1.1 - 1e-5);
  assert.ok(ring.p.some((v, i) => i % 3 === 2 && Math.abs(v - 0.06) < 1e-5));
});

test('Win.across: an opening on a wall-piece seam runs to the seam on both pieces (no pier left between them)', () => {
  const h = 8, wall = (a: number[], b: number[]) => ({type: 'WallSurface', rings: [[[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], h, b[1]], [a[0], h, a[1]]]]});
  const src = {nativeRing: [[0, 0], [12, 0], [12, 6], [0, 6]], surfaces: [
    wall([0, 0], [6, 0]), wall([6, 0], [12, 0]), wall([12, 0], [12, 6]), wall([12, 6], [0, 6]), wall([0, 6], [0, 0]),
    {type: 'RoofSurface', rings: [[[0, h, 0], [0, h, 6], [12, h, 6], [12, h, 0]]]},
  ]} as unknown as Src;
  /** brick area in the front plane z = 0 */
  const frontBrick = (across: boolean) => {
    const adds: {c: string; p: number[]}[] = [];
    const b = new Proxy({}, {get: () => (g: {getAttribute?: (n: string) => {array: ArrayLike<number>}}, c: string) => { const p = g?.getAttribute?.('position')?.array; if (p) adds.push({c, p: Array.from(p)}); }}) as unknown as BuildingTools;
    buildHandBlock(b, {src, wall: 'brick', roof: 'slate', ledge: 'concrete', setbackAbove: 99, plain: () => true,
      fronts: [{tag: 'f', a: [12, 0], b: [0, 0], n: [0, -1], segs: [{s: [0, 12], bands: [[99, 'brick']], wins: [{s: 6, w: 2, y: [0.5, 2.5], o: {depth: 0.3, back: 'dark', edge: 0}, across}]}]}]});
    let area = 0;
    for (const {c, p} of adds) if (c === 'brick') for (let i = 0; i < p.length; i += 9) {
      if ([p[i + 2], p[i + 5], p[i + 8]].some(z => Math.abs(z) > 1e-4)) continue;
      area += Math.abs((p[i + 3] - p[i]) * (p[i + 7] - p[i + 1]) - (p[i + 6] - p[i]) * (p[i + 4] - p[i + 1])) / 2;
    }
    return area;
  };
  // without: two 0.92 m halves (8 cm off each piece end); with: the whole 2 m opening
  assert.ok(Math.abs(frontBrick(false) - (96 - 2 * 2 * 0.92)) < 1e-3, `${frontBrick(false)}`);
  assert.ok(Math.abs(frontBrick(true) - (96 - 2 * 2)) < 1e-3, `${frontBrick(true)}`);
});

test('Front.facing: a wall 14 deg off a front matches it at the default 0.97 but not at facing 0.995', async () => {
  const {frontOf} = await import('./hand-block-kit');
  const th = 14 * Math.PI / 180, n: P2 = [Math.sin(th), Math.cos(th)];
  // a 3 m wall piece on the main line (outward +z), its centre 0.4 m from a facet line through the origin turned 14 deg
  const w = {i: 0, f: {origin: [0, 0] as P2, tangent: [1, 0] as P2, n: [0, 1] as P2}, len: 3, yb: 0, yt: 10, cx: 1.5, cz: 0, rect: true};
  const facet = {tag: 'facet', a: [0, 0] as P2, b: [Math.cos(th) * 3.4, -Math.sin(th) * 3.4] as P2, n, segs: []};
  assert.equal(frontOf([facet], w)?.F.tag, 'facet');
  assert.equal(frontOf([{...facet, facing: 0.995}], w), null);
  // the flat front itself still takes it
  assert.equal(frontOf([{...facet, facing: 0.995}, {tag: 'main', a: [-1, 0] as P2, b: [5, 0] as P2, n: [0, 1] as P2, segs: [], facing: 0.995}], w)?.F.tag, 'main');
});

// ---- squareFrontTops (lane rereview-ens-b-20261209) ----------------------------------------------------------------
import {squareFrontTops} from './hand-block-kit';

test('squareFrontTops squares a triangle-topped front wall to the run top and lowers the roof edge on the line', () => {
  // a 6 m front along x (z = 0), 3DBAG gable: eaves 8 m at the party walls, apex 12 m mid-front; a roof edge on the line
  const wall = {type: 'WallSurface', rings: [[[0, 0, 0], [6, 0, 0], [6, 8, 0], [3, 12, 0], [0, 8, 0]]]};
  const roof = {type: 'RoofSurface', rings: [[[0, 8, 0], [3, 12, 0], [3, 12, 10], [0, 8, 10]]]};
  const back = {type: 'WallSurface', rings: [[[0, 0, 10], [0, 8, 10], [6, 8, 10], [6, 0, 10]]]};
  const out = squareFrontTops([wall, roof, back], {a: [0, 0], b: [10, 0]}, [{s0: 0, s1: 6, top: 10.5}]);
  assert.equal(out.length, 3);
  const w = out.find(s => s.type === 'WallSurface' && s.rings[0].every(p => p[2] === 0))!;
  assert.deepEqual(w.rings[0].map(p => p[1]).sort((a, b) => a - b), [0, 0, 10.5, 10.5]);
  // same facing as the input (Newell x/z of the wall keep their sign)
  const n = (r: number[][]) => { let nz = 0; for (let k = 0; k < r.length; k++) { const a = r[k], c = r[(k + 1) % r.length]; nz += (a[0] - c[0]) * (a[1] + c[1]); } return Math.sign(nz); };
  assert.equal(n(w.rings[0]), n(wall.rings[0]));
  const rf = out.find(s => s.type === 'RoofSurface')!;
  assert.deepEqual(rf.rings[0].map(p => p[1]), [8, 10.5, 12, 8]);
  assert.equal(out.find(s => s === back), back);
});

test('squareFrontTops cuts a wall at a run end and keeps the part outside it; no runs is the identity', () => {
  const wall = {type: 'WallSurface', rings: [[[0, 0, 0], [10, 0, 0], [10, 9, 0], [0, 9, 0]]]};
  const out = squareFrontTops([wall], {a: [0, 0], b: [10, 0]}, [{s0: 4, s1: 10, top: 12}]);
  assert.equal(out.length, 2);
  const xs = (s: {rings: number[][][]}) => s.rings[0].map(p => p[0]);
  assert.deepEqual([Math.min(...xs(out[0])), Math.max(...xs(out[0]))], [0, 4]);
  assert.equal(Math.max(...out[0].rings[0].map(p => p[1])), 9);
  assert.equal(Math.max(...out[1].rings[0].map(p => p[1])), 12);
  const same = [wall];
  assert.equal(squareFrontTops(same, {a: [0, 0], b: [10, 0]}, []), same);
});

test('squareFrontTops with lift raises the roof edge on the line to the run top', () => {
  const roof = {type: 'RoofSurface', rings: [[[0, 8, 0], [3, 12, 0], [3, 12, 10], [0, 8, 10]]]};
  const [rf] = squareFrontTops([roof], {a: [0, 0], b: [10, 0]}, [{s0: 0, s1: 6, top: 10.5, lift: true}]);
  assert.deepEqual(rf.rings[0].map(p => p[1]), [10.5, 10.5, 12, 8]);
});

test('squareFrontTops gives a roof corner on a run end the run the roof lies over', () => {
  // roof over 4..8 (second run, top 16) with its corner at s 4, the first run (0..4, top 11) ending there
  const roof = {type: 'RoofSurface', rings: [[[4, 11.5, 0], [8, 14, 0], [8, 14, 10], [4, 11.5, 10]]]};
  const [rf] = squareFrontTops([roof], {a: [0, 0], b: [10, 0]}, [{s0: 0, s1: 4, top: 11, lift: true}, {s0: 4, s1: 8, top: 16, lift: true}]);
  assert.deepEqual(rf.rings[0].map(p => p[1]), [16, 16, 14, 11.5]);
});

test('flushFront lays front pieces on the line, drops the step wall between them, keeps the rest', async () => {
  const {flushFront} = await import('./hand-block-kit');
  // two front pieces along x: 0..5 at z = 0.06 (proud), 5..10 at z = 0; the 6 cm step wall at x = 5; a roof edge on the line
  const proud = {type: 'WallSurface', rings: [[[0, 0, 0.06], [5, 0, 0.06], [5, 9, 0.06], [0, 9, 0.06]]]};
  const step = {type: 'WallSurface', rings: [[[5, 0, 0.06], [5, 0, 0], [5, 9, 0], [5, 9, 0.06]]]};
  const flush = {type: 'WallSurface', rings: [[[5, 0, 0], [10, 0, 0], [10, 9, 0], [5, 9, 0]]]};
  const roof = {type: 'RoofSurface', rings: [[[0, 9, 0.06], [5, 9, 0.06], [5, 12, 6], [0, 12, 6]]]};
  const far = {type: 'WallSurface', rings: [[[0, 0, 0.5], [0, 9, 0.5], [0, 9, 6]]]};
  const out = flushFront([proud, step, flush, roof, far], {a: [0, 0], b: [10, 0]}, 0, 10, 0.15);
  assert.equal(out.length, 4);
  assert.ok(out[0].rings[0].every(p => Math.abs(p[2]) < 1e-12));
  assert.equal(out[1], flush);
  assert.deepEqual(out[2].rings[0].map(p => +p[2].toFixed(9)), [0, 0, 6, 6]);
  assert.equal(out[3], far);
  const same = [proud];
  assert.equal(flushFront(same, {a: [0, 0], b: [10, 0]}, 0, 0), same);
  // outside the span: unchanged
  assert.equal(flushFront([proud], {a: [0, 0], b: [10, 0]}, 6, 10)[0], proud);
});

test('squareFrontTops with keepRoof squares the wall and leaves the roof on the line alone', () => {
  const wall = {type: 'WallSurface', rings: [[[0, 0, 0], [6, 0, 0], [6, 8, 0], [3, 12, 0], [0, 8, 0]]]};
  const roof = {type: 'RoofSurface', rings: [[[0, 8, 0], [3, 12, 0], [3, 12, 10], [0, 8, 10]]]};
  const out = squareFrontTops([wall, roof], {a: [0, 0], b: [10, 0]}, [{s0: 0, s1: 6, top: 9.5, lift: true, keepRoof: true}]);
  assert.deepEqual(out[0].rings[0].map(p => p[1]).sort((a, b) => a - b), [0, 0, 9.5, 9.5]);
  assert.equal(out[1], roof);
});

test('mansardPerPand: each listed pand gets its own mansard at its eaves; an unlisted pand keeps its roof', async () => {
  const {mansardPerPand} = await import('./canal-ensemble-kit');
  // two 6 x 10 m boxes side by side: pand 0 to 12 m with a shard roof, pand 1 to 15 m
  const box = (x0: number, h: number) => {
    const c = [[x0, 0], [x0 + 6, 0], [x0 + 6, 10], [x0, 10]];
    const walls = c.map((p, k) => { const q = c[(k + 1) % 4]; return {type: 'WallSurface', rings: [[[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]]]}; });
    const roofs = [[[x0, h, 0], [x0 + 6, h, 0], [x0 + 6, h + 1, 5], [x0, h + 1, 5]], [[x0, h + 1, 5], [x0 + 6, h + 1, 5], [x0 + 6, h, 10], [x0, h, 10]]]
      .map(r => ({type: 'RoofSurface', rings: [r]}));
    return [...walls, ...roofs];
  };
  const surfaces = [...box(0, 12), ...box(6, 15)];
  const pandOf = surfaces.map((_, i) => (i < 6 ? 0 : 1));
  const r = mansardPerPand(surfaces, pandOf, {0: {eaves: 12, top: 14, depth: 2}});
  assert.equal(r.surfaces.length, r.pands.length);
  assert.ok(!r.pands.includes(-1), 'new roofs take their pand');
  const roofs0 = r.surfaces.filter((s, i) => r.pands[i] === 0 && s.type === 'RoofSurface');
  assert.ok(roofs0.length > 2, 'pand 0 drawn as a mansard');
  assert.equal(Math.max(...roofs0.flatMap(s => s.rings[0].map(p => p[1]))), 14);
  // pand 1 untouched: its walls and its two shards, in order
  assert.deepEqual(r.surfaces.filter((_, i) => r.pands[i] === 1), surfaces.slice(6));
  // absent: byte-identical pass-through
  assert.deepEqual(mansardPerPand(surfaces, pandOf, {}).surfaces, surfaces);
});

test('houseShells: a listed pand redrawn from its footprint under a saddle along the street; others untouched', async () => {
  const {houseShells} = await import('./canal-ensemble-kit');
  // two 6 x 20 m lots fronting z = 0 (street to -z); pand 0 with 3DBAG shards, pand 1 kept
  const box = (x0: number, h: number) => {
    const c = [[x0, 0], [x0 + 6, 0], [x0 + 6, 20], [x0, 20]];
    const walls = c.map((p, k) => { const q = c[(k + 1) % 4]; return {type: 'WallSurface', rings: [[[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]]]}; });
    return [...walls, {type: 'RoofSurface', rings: [[[x0, h, 0], [x0 + 6, h, 0], [x0 + 6, h, 20], [x0, h, 20]]]}];
  };
  const surfaces = [...box(0, 12), ...box(6, 15)];
  const pandOf = surfaces.map((_, i) => (i < 5 ? 0 : 1));
  const rings = [[[0, 0], [6, 0], [6, 20], [0, 20]], [[6, 0], [12, 0], [12, 20], [6, 20]]];
  const street = {a: [0, 0] as [number, number], n: [0, -1] as [number, number]};
  const r = houseShells(surfaces, pandOf, rings, street, {0: {depth: 12, eaves: 12, ridge: 15, rear: 6}});
  assert.equal(r.surfaces.length, r.pands.length);
  assert.deepEqual(r.surfaces.filter((_, i) => r.pands[i] === 1), surfaces.slice(5));
  const mine = r.surfaces.filter((_, i) => r.pands[i] === 0);
  const roofY = mine.filter(s => s.type === 'RoofSurface').flatMap(s => s.rings[0].map(p => p[1]));
  assert.equal(Math.max(...roofY), 15, 'ridge');
  assert.ok(roofY.includes(6), 'flat rear wing');
  // the ridge runs along the street at half the main body's depth
  const ridge = mine.filter(s => s.type === 'RoofSurface').flatMap(s => s.rings[0]).filter(p => p[1] === 15);
  assert.ok(ridge.every(p => Math.abs(p[2] - 6) < 1e-6));
  // the front wall is one rectangle to the eaves; the side walls carry the ridge vertex
  const front = mine.filter(s => s.type === 'WallSurface' && s.rings[0].every(p => p[2] === 0));
  assert.equal(front.length, 1);
  assert.equal(Math.max(...front[0].rings[0].map(p => p[1])), 12);
  const side = mine.filter(s => s.type === 'WallSurface' && s.rings[0].every(p => p[0] === 0) && s.rings[0].some(p => p[1] === 15));
  assert.equal(side.length, 1);
  // roofs face up
  for (const s of mine.filter(q => q.type === 'RoofSurface')) {
    const [a, b, c] = s.rings[0];
    assert.ok((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0);
  }
  // absent: unchanged
  assert.equal(houseShells(surfaces, pandOf, rings, street, {}).surfaces, surfaces);
});

import {segmentalArc} from './hand-block-kit';
test('segmental head: one circle through both springs and the crown, level at the crown; absent = the pointed arc', () => {
  const w = 1.3, spring = 2.9, apex = 3.2, {left, right} = pointedArc(w, spring, apex, 6, 0, true);
  assert.deepEqual(left, segmentalArc(w, spring, apex, 6).left);
  assert.ok(Math.abs(left[0][0] + 0.65) < 1e-9 && Math.abs(left[0][1] - spring) < 1e-9);
  assert.ok(Math.abs(left[6][0]) < 1e-9 && Math.abs(left[6][1] - apex) < 1e-9);
  assert.ok(Math.abs(right[6][0] - 0.65) < 1e-9 && Math.abs(right[6][1] - spring) < 1e-9);
  const R = (0.3 ** 2 + 0.65 ** 2) / 0.6, cy = apex - R;
  for (const [x, y] of left) assert.ok(Math.abs(Math.hypot(x, y - cy) - R) < 1e-9);
  // level at the crown: the last segment is shallower than the first
  const slope = (a: P2, c: P2) => Math.abs((c[1] - a[1]) / (c[0] - a[0]));
  assert.ok(slope(left[5], left[6]) < 0.1 && slope(left[0], left[1]) > slope(left[5], left[6]));
  const ext = pointedArc(w, spring, apex, 6, 0.2, true);
  for (const [x, y] of ext.left) assert.ok(Math.abs(Math.hypot(x, y - cy) - (R + 0.2)) < 1e-9);
  assert.deepEqual(pointedArc(w, spring, apex, 6, 0, false), pointedArc(w, spring, apex, 6));
});

test('houseShells across: a gable-fronted saddle, ridge back from the street over the middle of the front', async () => {
  const {houseShells} = await import('./canal-ensemble-kit');
  const c = [[0, 0], [6, 0], [6, 20], [0, 20]];
  const walls = c.map((p, k) => { const q = c[(k + 1) % 4]; return {type: 'WallSurface', rings: [[[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 12, q[1]], [p[0], 12, p[1]]]]}; });
  const surfaces = [...walls, {type: 'RoofSurface', rings: [[[0, 12, 0], [6, 12, 0], [6, 12, 20], [0, 12, 20]]]}];
  const pandOf = surfaces.map(() => 0);
  const street = {a: [0, 0] as [number, number], n: [0, -1] as [number, number]};
  const plain = houseShells(surfaces, pandOf, [c], street, {0: {depth: 12, eaves: 12, ridge: 15, rear: 6}});
  const r = houseShells(surfaces, pandOf, [c], street, {0: {depth: 12, eaves: 12, ridge: 15, rear: 6, across: true}});
  assert.notDeepEqual(r.surfaces, plain.surfaces);
  const roofs = r.surfaces.filter(s => s.type === 'RoofSurface');
  // the ridge runs back from the street at x = 3, from the front to the main body's back (z = 12)
  const ridge = roofs.flatMap(s => s.rings[0]).filter(p => p[1] === 15);
  assert.ok(ridge.length && ridge.every(p => Math.abs(p[0] - 3) < 1e-6 && p[2] <= 12 + 1e-6));
  assert.ok(ridge.some(p => p[2] === 0) && ridge.some(p => Math.abs(p[2] - 12) < 1e-6));
  // eaves on the side walls, the flat wing behind at its own height
  assert.ok(roofs.flatMap(s => s.rings[0]).filter(p => p[0] === 0 && p[2] < 12).every(p => p[1] === 12));
  assert.ok(roofs.flatMap(s => s.rings[0]).some(p => p[1] === 6));
  // the front wall rises to a point over its middle
  const front = r.surfaces.filter(s => s.type === 'WallSurface' && s.rings[0].every(p => p[2] === 0));
  assert.equal(front.length, 1);
  assert.ok(front[0].rings[0].some(p => p[0] === 3 && p[1] === 15));
  assert.equal(Math.max(...front[0].rings[0].filter(p => p[0] === 0 || p[0] === 6).map(p => p[1])), 12);
  for (const s of roofs) {
    const [a, b, d] = s.rings[0];
    assert.ok((b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) > 0, 'roofs face up');
  }
  // without across the saddle is unchanged (the option is byte-identical when absent)
  assert.deepEqual(houseShells(surfaces, pandOf, [c], street, {0: {depth: 12, eaves: 12, ridge: 15, rear: 6, across: false}}).surfaces, plain.surfaces);
});

import {ringVoussoirColours} from './hand-block-kit';
test('ring voussoirs: two colours alternating from each foot, mirrored about the crown', () => {
  assert.deepEqual(ringVoussoirColours(6, 'y', 'r'), ['y', 'r', 'y', 'y', 'r', 'y']);
  assert.deepEqual(ringVoussoirColours(8, 'y', 'r'), ['y', 'r', 'y', 'r', 'r', 'y', 'r', 'y']);
  assert.deepEqual(ringVoussoirColours(1, 'y', 'r'), ['y']);
});

test('houseShells steps: a lower bay over part of the front, its own roof, step walls, both heights at the step', async () => {
  const {houseShells} = await import('./canal-ensemble-kit');
  const c = [[0, 0], [6, 0], [6, 20], [0, 20]];
  const walls = c.map((p, k) => { const q = c[(k + 1) % 4]; return {type: 'WallSurface', rings: [[[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 12, q[1]], [p[0], 12, p[1]]]]}; });
  const surfaces = [...walls, {type: 'RoofSurface', rings: [[[0, 12, 0], [6, 12, 0], [6, 12, 20], [0, 12, 20]]]}];
  const pandOf = surfaces.map(() => 0);
  const street = {a: [0, 0] as [number, number], n: [0, -1] as [number, number]};
  const base = {depth: 12, eaves: 14, ridge: 14, rear: 6};
  const plain = houseShells(surfaces, pandOf, [c], street, {0: base});
  // absent and empty: byte-identical
  assert.deepEqual(houseShells(surfaces, pandOf, [c], street, {0: {...base, steps: []}}).surfaces, plain.surfaces);
  const r = houseShells(surfaces, pandOf, [c], street, {0: {...base, steps: [{a: [4, 0], b: [6, 0], top: 10, depth: 3, rise: 1}]}});
  const roofs = r.surfaces.filter(s => s.type === 'RoofSurface');
  // the bay's roof: 10 at the front, 11 at the cut, only over x 4..6, z 0..3
  const bay = roofs.flatMap(s => s.rings[0]).filter(p => p[1] < 12 && p[1] > 6);
  assert.ok(bay.length && bay.every(p => p[0] >= 4 - 1e-6 && p[2] <= 3 + 1e-6));
  assert.ok(bay.some(p => p[1] === 10 && p[2] === 0) && bay.some(p => p[1] === 11 && Math.abs(p[2] - 3) < 1e-6));
  // the main roof keeps 14 and leaves the bay open
  const tri = (s: {rings: number[][][]}) => s.rings[0];
  const over = (t: number[][], x: number, z: number) => {
    const [a, b, d] = t, s0 = (b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0]), s1 = (d[0] - b[0]) * (z - b[2]) - (d[2] - b[2]) * (x - b[0]), s2 = (a[0] - d[0]) * (z - d[2]) - (a[2] - d[2]) * (x - d[0]);
    return (s0 >= 0 && s1 >= 0 && s2 >= 0) || (s0 <= 0 && s1 <= 0 && s2 <= 0);
  };
  assert.deepEqual(roofs.map(tri).filter(t => over(t, 5.5, 1)).map(t => Math.max(...t.map(p => p[1]))), [11]);
  assert.deepEqual(roofs.map(tri).filter(t => over(t, 2, 1.5)).map(t => t[0][1]), [14]);
  // the front wall steps at x = 4: both 14 and 10 there, 10 at x = 6
  const front = r.surfaces.filter(s => s.type === 'WallSurface' && s.rings[0].every(p => p[2] === 0));
  assert.equal(front.length, 1);
  const f = front[0].rings[0];
  assert.ok(f.some(p => p[0] === 4 && p[1] === 14) && f.some(p => p[0] === 4 && p[1] === 10) && f.some(p => p[0] === 6 && p[1] === 10));
  // the side wall at x = 6 steps at z = 3 from 11 up to 14
  const side = r.surfaces.filter(s => s.type === 'WallSurface' && s.rings[0].every(p => p[0] === 6));
  assert.ok(side.some(s => s.rings[0].some(p => Math.abs(p[2] - 3) < 1e-6 && p[1] === 11) && s.rings[0].some(p => Math.abs(p[2] - 3) < 1e-6 && p[1] === 14)));
  // step walls: one along x = 4 (z 0..3) from the bay roof up to 14, one across at z = 3 (x 4..6) from 11 to 14
  const stepX = r.surfaces.filter(s => s.type === 'WallSurface' && s.rings[0].every(p => Math.abs(p[0] - 4) < 1e-6));
  const stepZ = r.surfaces.filter(s => s.type === 'WallSurface' && s.rings[0].every(p => Math.abs(p[2] - 3) < 1e-6));
  assert.equal(stepX.length, 1);
  assert.equal(stepZ.length, 1);
  assert.equal(Math.min(...stepZ[0].rings[0].map(p => p[1])), 11);
  assert.equal(Math.max(...stepX[0].rings[0].map(p => p[1])), 14);
  // the step wall along x = 4 faces the bay (+x) with the same handedness as the front facing the street (-z)
  const newell = (ring: number[][]) => ring.reduce((n, p, i) => {
    const q = ring[(i + 1) % ring.length];
    return [n[0] + (p[1] - q[1]) * (p[2] + q[2]), n[1] + (p[2] - q[2]) * (p[0] + q[0]), n[2] + (p[0] - q[0]) * (p[1] + q[1])];
  }, [0, 0, 0]);
  const hand = -Math.sign(newell(f)[2]);
  assert.ok(hand !== 0 && hand * newell(stepX[0].rings[0])[0] > 0, 'step wall faces the bay');
  assert.ok(hand * -newell(stepZ[0].rings[0])[2] > 0, 'cross step wall faces the street');
  for (const s of roofs) {
    const [a, b, d] = s.rings[0];
    assert.ok((b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) > 0, 'roofs face up');
  }
});

// ---- a window across a gable foot (lane mon-gable-cut-20261211) ---------------------------------------------------------
import {cutGable, gableWall} from './shell-gable-fit';
import {notchShellRing, trimToWall, wallInfo} from './hand-block-kit';

test('cutGable: an opening reaching the foot notches it, one above the foot is a hole, one below the foot cuts nothing', () => {
  const tri: P2[] = [[0, 6], [6, 6], [3, 9]];
  const n = cutGable(tri, [{s: 3, w: 1, y: [5, 7]}]);
  assert.deepEqual(n.outline, [[0, 6], [2.5, 6], [2.5, 7], [3.5, 7], [3.5, 6], [6, 6], [3, 9]]);
  assert.deepEqual(n.holes, []);
  // the foot edge wound the other way keeps the notch in its own direction
  assert.deepEqual(cutGable([[6, 6], [0, 6], [3, 9]], [{s: 3, w: 1, y: [5, 7]}]).outline, [[6, 6], [3.5, 6], [3.5, 7], [2.5, 7], [2.5, 6], [0, 6], [3, 9]]);
  assert.deepEqual(cutGable(tri, [{s: 3, w: 1, y: [6.5, 7.5]}]), {outline: tri, holes: [[[2.5, 6.5], [3.5, 6.5], [3.5, 7.5], [2.5, 7.5]]]});
  assert.deepEqual(cutGable(tri, [{s: 3, w: 1, y: [4, 5.99]}]), {outline: tri, holes: []});
});

test('gableWall: no openings draws exactly as before; openings cut the solid and glaze the gable part', () => {
  const tri: P2[] = [[0, 6], [6, 6], [3, 9]], f = {origin: [0, 0] as P2, tangent: [1, 0] as P2, n: [0, 1] as P2};
  const a = recorder(), e = recorder(), c = recorder();
  gableWall(a.b, f, tri, 0.35, 'brick');
  gableWall(e.b, f, tri, 0.35, 'brick', 0.05, []);
  assert.deepEqual(e.log, a.log);
  gableWall(c.b, f, tri, 0.35, 'brick', 0.05, [{s: 3, w: 1, y: [5, 7]}]);
  assert.notDeepEqual(c.log, a.log);
  assert.ok((c.perColour.get('glass') ?? 0) > 0 && !a.perColour.has('glass'));
});

/** The box with its front (z = 0) a gable end: foot 0, eaves 8, apex 11 over x = 6. */
function gableEndSrc(): Src {
  const s = boxSrc();
  s.surfaces[0] = {type: 'WallSurface', rings: [[[0, 0, 0], [12, 0, 0], [12, 8, 0], [6, 11, 0], [0, 8, 0]]]} as never;
  return s;
}
test('Win.gable: the wall cuts an opening across its top and the shell gable-end above is notched with it; absent, as before', () => {
  const win = (gable?: boolean): BlockOpts => ({...base(), src: gableEndSrc(),
    fronts: [{tag: 'g', a: [12, 0], b: [0, 0], n: [0, -1], segs: [{s: [0, 12], bands: [[99, 'brick']], wins: [{s: 6, w: 1, y: [7.5, 9], ...(gable === undefined ? {} : {gable})}]}]}]});
  const none = recorder(), off = recorder(), on = recorder();
  buildHandBlock(none.b, win());
  buildHandBlock(off.b, win(false));
  assert.deepEqual(off.log, none.log);
  buildHandBlock(on.b, win(true));
  // absent: the opening past the wall's top is dropped; set: cut and glazed (the other walls carry the same inferred grid)
  assert.ok((on.perColour.get('glass') ?? 0) > (none.perColour.get('glass') ?? 0));
  // the shell part above the eaves, notched to 9 m over x 5.5..6.5
  const src = gableEndSrc(), w = wallInfo(src, src.surfaces[0], 0)!;
  assert.equal(w.stepTop, 8);
  const F = win(true).fronts[0], up = [[0, 8, 0], [12, 8, 0], [6, 11, 0]];
  const ring = notchShellRing(up, {...w, yt: 8}, {F, s0: 0});
  assert.deepEqual(ring.map(p => p.map(v => +v.toFixed(6))), [[0, 8, 0], [5.5, 8, 0], [5.5, 9, 0], [6.5, 9, 0], [6.5, 8, 0], [12, 8, 0], [6, 11, 0]]);
  // no gable opening reaching the wall: the very same ring
  assert.equal(notchShellRing(up, {...w, yt: 8}, {F: win(false).fronts[0], s0: 0}), up);
});

test('houseShells jog: a stoop BAG draws before the front is left off and the front stays on its line; absent, as before', async () => {
  const {houseShells} = await import('./canal-ensemble-kit');
  // a 6 x 20 m lot (street at z = 0, outward -z) whose outline takes in a 2 x 1.6 m stoop before the front
  const c = [[0, 0], [2, 0], [2, -1.6], [4, -1.6], [4, 0], [6, 0], [6, 20], [0, 20]];
  const walls = c.map((p, k) => { const q = c[(k + 1) % c.length]; return {type: 'WallSurface', rings: [[[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 12, q[1]], [p[0], 12, p[1]]]]}; });
  const surfaces = [...walls, {type: 'RoofSurface', rings: [[[0, 12, 0], [6, 12, 0], [6, 12, 20], [0, 12, 20]]]}];
  const pandOf = surfaces.map(() => 0);
  const street = {a: [0, 0] as [number, number], n: [0, -1] as [number, number]};
  const base = {depth: 12, eaves: 14, ridge: 14, rear: 6};
  const plain = houseShells(surfaces, pandOf, [c], street, {0: base});
  // without the jog the stoop's 2 m edge is taken for the front: walls stand 1.6 m before the house
  const zs = (r: typeof plain) => r.surfaces.filter(s => s.type === 'WallSurface').flatMap(s => s.rings[0].map(p => p[2]));
  assert.ok(Math.min(...zs(plain)) < -1.5);
  const j = houseShells(surfaces, pandOf, [c], street, {0: {...base, jog: {a: [0, 0], n: [0, -1]}}});
  assert.equal(Math.min(...zs(j)), 0);
  // a jog line no corner stands before: the same shells as without it
  assert.deepEqual(houseShells(surfaces, pandOf, [c], street, {0: {...base, jog: {a: [0, -2], n: [0, -1]}}}).surfaces, plain.surfaces);
});

// ---- shutter leaves (lane mon-herengracht-155-165-20261211) ------------------------------------------------------------
import {drawShutters} from './hand-block-kit';

test('Win.shutters: leaves beside a drawn opening, in their colour; absent, exactly as before', () => {
  const win = (shutters?: boolean): BlockOpts => ({...base(),
    fronts: [{tag: 'w', a: [12, 0], b: [0, 0], n: [0, -1], segs: [{s: [0, 12], bands: [[99, 'brick']], wins: [{s: 6, w: 1.6, y: [2, 4],
      ...(shutters ? {shutters: {c: 'white' as const, width: 0.8}} : {})}]}]}]});
  const none = recorder(), on = recorder();
  buildHandBlock(none.b, win());
  buildHandBlock(on.b, win(true));
  assert.ok(!none.perColour.has('white'));
  // two leaves, a box each
  assert.equal(on.perColour.get('white'), 2 * 24);
  assert.deepEqual(on.log.filter(l => !l.includes(':white:')), none.log);
});

test('drawShutters: a flat-open leaf lies on the wall face beside the jamb, nothing inside the opening', () => {
  const f = {origin: [0, 0] as P2, tangent: [1, 0] as P2, n: [0, 1] as P2}, r = recorder();
  drawShutters(r.b, {f, len: 10}, 5, 2, [1, 3], {c: 'white', leaves: 1, width: 1});
  const xs: number[] = [], zs: number[] = [];
  for (const l of r.log) { const v = l.split(':')[2].split(',').map(Number); for (let i = 0; i < v.length; i += 3) { xs.push(v[i]); zs.push(v[i + 2]); } }
  assert.deepEqual([Math.min(...xs), Math.max(...xs)].map(v => +v.toFixed(4)), [3, 4]);
  assert.deepEqual([Math.min(...zs), Math.max(...zs)].map(v => +v.toFixed(4)), [0, 0.06]);
});

// ---- shutterLeaves layout (src/canalRecall/landmarks/shutterLeaves.ts; lane mon-herengracht-155-165-20261211) ----------
import {shutterLeaves} from '../../src/canalRecall/landmarks/shutterLeaves';

const span = (c: [number, number][], k: 0 | 1) => [Math.min(...c.map(p => p[k])), Math.max(...c.map(p => p[k]))];

test('a pair folded flat lies on the wall either side of the opening, its thickness proud of the face', () => {
  // Herengracht 157: a 1.75 m loading door at t = 3, leaves 0.85 m
  const [l, r] = shutterLeaves(3, 1.75, [4, 5.5], {width: 0.85});
  assert.equal(l.side, -1);
  assert.deepEqual(span(l.corners, 0), [3 - 0.875 - 0.85, 3 - 0.875]);
  assert.deepEqual(span(r.corners, 0), [3 + 0.875, 3 + 0.875 + 0.85]);
  for (const leaf of [l, r]) {
    assert.deepEqual(span(leaf.corners, 1), [0, 0.06]);
    assert.equal(leaf.y0, 4);
    assert.equal(leaf.y1, 5.5);
  }
});

test('closed leaves meet in the middle of the opening in front of it; square-open ones stand off the wall at the jambs', () => {
  const [l, r] = shutterLeaves(0, 2, [0, 2], {open: 0});
  assert.deepEqual(span(l.corners, 0), [-1, 0]);
  assert.deepEqual(span(r.corners, 0), [0, 1]);
  assert.deepEqual(span(l.corners, 1), [0, 0.06]);
  const [ls, rs] = shutterLeaves(0, 2, [0, 2], {open: 90});
  assert.deepEqual(span(ls.corners, 1), [0, 1]);
  assert.deepEqual(span(ls.corners, 0), [-1.06, -1]);
  assert.deepEqual(span(rs.corners, 0), [1, 1.06]);
});

test('one leaf hangs on the side asked; leaves span their own height; rails only on flat leaves', () => {
  const [one] = shutterLeaves(0, 1, [0, 2], {leaves: 1, side: 1, y: [0.2, 1.8]});
  assert.equal(one.side, 1);
  assert.deepEqual(span(one.corners, 0), [0.5, 1.5]);
  assert.equal(one.y0, 0.2);
  const [a] = shutterLeaves(0, 1, [0, 2], {rails: 2});
  assert.equal(a.rails.length, 2);
  assert.ok(a.rails.every(r => r.o === 0.06 && r.d >= 0.05 && r.y > 0 && r.y + r.h < 2));
  assert.equal(shutterLeaves(0, 1, [0, 2], {rails: 2, open: 120})[0].rails.length, 0);
});

test('bad input throws', () => {
  assert.throws(() => shutterLeaves(0, 0, [0, 1]));
  assert.throws(() => shutterLeaves(0, 1, [1, 1]));
  assert.throws(() => shutterLeaves(0, 1, [0, 1], {open: 200}));
});

// ---- hoist beam (src/canalRecall/landmarks/hoistBeam.ts; lane mon-herengracht-pass2-20261212) ----------------------------
import {hoistBeamParts} from '../../src/canalRecall/landmarks/hoistBeam';
import {drawHoistBeam} from './hand-block-kit';

test('hoistBeamParts: a bare beam by default, sunk into the wall and reaching out', () => {
  const [beam, ...rest] = hoistBeamParts(2, 14);
  assert.equal(rest.length, 0);
  assert.deepEqual(beam, {part: 'beam', t: 2, w: 0.16, y: 14, h: 0.2, o: -0.1, d: 1, tilt: 0});
});
test('hoistBeamParts: a hood of two mirrored boards over the beam, a hook at its end', () => {
  const p = hoistBeamParts(0, 10, {reach: 1, hood: {pitch: 40, half: 0.3}, hook: {drop: 0.4}});
  const hood = p.filter(q => q.part === 'hood'), hook = p.find(q => q.part === 'hook')!;
  assert.equal(hood.length, 2);
  assert.equal(hood[0].t, -hood[1].t);
  assert.equal(hood[0].tilt, -hood[1].tilt);
  assert.ok(hood.every(q => q.y > 10.2 && q.d > 1));
  assert.ok(hook.y + hook.h === 10 && hook.o > 0.8 && hook.o < 1);
  assert.throws(() => hoistBeamParts(0, 10, {reach: 0}));
  assert.throws(() => hoistBeamParts(0, 10, {hood: {half: 0.05}}));
});
test('drawHoistBeam: the beam stands square off the wall face to its reach', () => {
  const f = {origin: [0, 0] as P2, tangent: [1, 0] as P2, n: [0, 1] as P2}, r = recorder();
  drawHoistBeam(r.b, {f, len: 10}, 5, 12, {c: 'dark', reach: 0.8});
  const xs: number[] = [], ys: number[] = [], zs: number[] = [];
  for (const l of r.log) { const v = l.split(':')[2].split(',').map(Number); for (let i = 0; i < v.length; i += 3) { xs.push(v[i]); ys.push(v[i + 1]); zs.push(v[i + 2]); } }
  assert.deepEqual([Math.min(...xs), Math.max(...xs)].map(v => +v.toFixed(4)), [4.92, 5.08]);
  assert.deepEqual([Math.min(...ys), Math.max(...ys)].map(v => +v.toFixed(4)), [12, 12.2]);
  assert.deepEqual([Math.min(...zs), Math.max(...zs)].map(v => +v.toFixed(4)), [-0.1, 0.8]);
});

test('houseShells acrossOnFront: the gable-fronted ridge over the front, not over a body that widens behind it', async () => {
  const {houseShells} = await import('./canal-ensemble-kit');
  // a 6 m front (x 0..6) whose body widens to x = -3 from z = 4 back
  const c = [[0, 0], [6, 0], [6, 20], [-3, 20], [-3, 4], [0, 4]];
  const walls = c.map((p, k) => { const q = c[(k + 1) % c.length]; return {type: 'WallSurface', rings: [[[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 12, q[1]], [p[0], 12, p[1]]]]}; });
  const surfaces = [...walls, {type: 'RoofSurface', rings: [c.map(p => [p[0], 12, p[1]])]}];
  const pandOf = surfaces.map(() => 0);
  const street = {a: [0, 0] as [number, number], n: [0, -1] as [number, number]};
  const o = {depth: 12, eaves: 12, ridge: 15, rear: 6, across: true};
  const body = houseShells(surfaces, pandOf, [c], street, {0: o});
  const onFront = houseShells(surfaces, pandOf, [c], street, {0: {...o, acrossOnFront: true}});
  const ridgeX = (r: typeof body) => [...new Set(r.surfaces.filter(s => s.type === 'RoofSurface').flatMap(s => s.rings[0]).filter(p => p[1] === 15).map(p => Math.round(p[0] * 1e6) / 1e6))];
  assert.deepEqual(ridgeX(body), [1.5]);
  assert.deepEqual(ridgeX(onFront), [3]);
  // the front wall peaks over its own middle; the roof still covers the whole body (no part of the plan left open)
  const front = onFront.surfaces.filter(s => s.type === 'WallSurface' && s.rings[0].every(p => p[2] === 0));
  assert.ok(front.some(s => s.rings[0].some(p => p[0] === 3 && p[1] === 15)));
  const roofArea = (r: typeof body) => r.surfaces.filter(s => s.type === 'RoofSurface').reduce((a, s) => {
    const g = s.rings[0]; let A = 0; for (let i = 0; i < g.length; i++) { const p = g[i], q = g[(i + 1) % g.length]; A += p[0] * q[2] - q[0] * p[2]; } return a + Math.abs(A) / 2; }, 0);
  assert.ok(Math.abs(roofArea(onFront) - roofArea(body)) < 1e-6);
  // absent: byte-identical
  assert.deepEqual(houseShells(surfaces, pandOf, [c], street, {0: {...o, acrossOnFront: undefined}}), body);
});

// ---- round-topped shutter leaves and date tablets (lane mon-geldersekade-20261212, Kromme Waal 33-34) ----------------
import {dateTabletLayout} from '../../src/canalRecall/landmarks/dateTablet';

test('shutterLeaves roundTop: the free top corner is a quarter round, the hinge side square; absent, no outline', () => {
  const [l, r] = shutterLeaves(4, 1.6, [5, 7.4], {width: 0.8, roundTop: 0.5});
  for (const leaf of [l, r]) {
    const o = leaf.outline!;
    assert.ok(o.length > 4);
    const xs = o.map(p => p[0]), ys = o.map(p => p[1]);
    assert.equal(Math.min(...xs), leaf.x[0]); assert.equal(Math.max(...xs), leaf.x[1]);
    assert.equal(Math.min(...ys), 5); assert.equal(Math.max(...ys), 7.4);
    // the hinge (x = 0) runs to the full height; the free edge stops a radius under it
    assert.ok(o.some(p => p[0] === 0 && p[1] === 7.4));
    const free = l === leaf ? 0.8 : -0.8;
    assert.equal(Math.max(...o.filter(p => p[0] === free).map(p => p[1])), 6.9);
    // every arc point lies on the round's circle
    const cx = l === leaf ? 0.3 : -0.3;
    for (const p of o.filter(q => q[1] > 6.9 && q[0] !== 0)) assert.ok(Math.abs(Math.hypot(p[0] - cx, p[1] - 6.9) - 0.5) < 1e-5);
  }
  assert.equal(shutterLeaves(4, 1.6, [5, 7.4], {width: 0.8}).some(x => x.outline), false);
  assert.deepEqual(shutterLeaves(4, 1.6, [5, 7.4], {width: 0.8, roundTop: 0}), shutterLeaves(4, 1.6, [5, 7.4], {width: 0.8}));
  // capped at the leaf: a radius wider than the leaf rounds the whole top into a quarter circle
  const [c] = shutterLeaves(0, 1, [0, 3], {leaves: 1, roundTop: 2});
  assert.ok(c.outline!.every(p => p[1] <= 3 && p[0] >= 0 && p[0] <= 1));
});

test('drawShutters: a round-topped leaf is drawn as its extruded outline, lying on the wall face beside the jamb', () => {
  const f = {origin: [0, 0] as P2, tangent: [1, 0] as P2, n: [0, 1] as P2}, r = recorder();
  drawShutters(r.b, {f, len: 10}, 5, 2, [1, 3], {c: 'red', leaves: 2, width: 0.9, roundTop: 0.4});
  assert.equal(r.log.length, 2);
  for (const l of r.log) {
    const v = l.split(':')[2].split(',').map(Number), xs: number[] = [], ys: number[] = [], zs: number[] = [];
    for (let i = 0; i < v.length; i += 3) { xs.push(v[i]); ys.push(v[i + 1]); zs.push(v[i + 2]); }
    assert.ok(Math.min(...zs) >= -1e-4 && Math.max(...zs) <= 0.06 + 1e-4, 'flat on the face');
    assert.ok(Math.max(...xs) <= 4 + 1e-4 || Math.min(...xs) >= 6 - 1e-4, 'beside the opening');
    assert.deepEqual([Math.min(...ys), Math.max(...ys)].map(q => +q.toFixed(4)), [1, 3]);
  }
});

test('dateTabletLayout: a pointed banner, the figures centred inside it; swallow and square ends', () => {
  const L = dateTabletLayout({text: '1745', width: 1.4, height: 0.45});
  assert.equal(L.outline.length, 6);
  assert.deepEqual(L.outline.map(p => p[0]).sort((a, b) => a - b)[0], -0.7);
  assert.ok(L.outline.some(p => p[0] === 0.7 && p[1] === 0.225), 'the point at mid-height');
  const {px, pxY, y0, width} = L.glyph;
  assert.ok(px > 0 && px <= pxY + 1e-9);
  assert.ok(Math.abs(width - 23 * px) < 1e-5);
  assert.ok(width <= 1.4 - 2 * 0.15 + 1e-6, 'between the points');
  assert.ok(y0 > 0 && y0 + 7 * pxY <= 0.45 + 1e-6);
  const sw = dateTabletLayout({text: 'MDCLXXXII', width: 2.2, height: 0.3, ends: 'swallow'});
  assert.ok(sw.outline.some(p => p[0] === -1 && p[1] === 0.15), 'the notch');
  assert.deepEqual(dateTabletLayout({text: '1878', width: 1, height: 0.4, ends: 'square'}).outline, [[-0.5, 0], [0.5, 0], [0.5, 0.4], [-0.5, 0.4]]);
  assert.throws(() => dateTabletLayout({text: '17.45', width: 1, height: 0.4}));
  assert.throws(() => dateTabletLayout({text: '1745', width: 0.2, height: 0.4}));
});

// ---- open retail bays (retailBay(), live retail plan 2026-12-17) ----
import {buildHandBlock, clampBayDepth, retailBay, shop, takeRetailBays, type Front} from './hand-block-kit';
import {joinBayParts, leftToRight, nativeToEastNorth, nativeToLngLat, pandOfBay, retailBaySidecar} from './retail-bay-sidecar';
import {bayEdge} from '../../src/canalRecall/retailBays/frame';
import {bayProblems} from '../../src/canalRecall/retailBays/safeguard';
import type {BuildingTools} from './cultural-builders';

/** A 10 m wide, `deep` m deep, 10 m tall box (native x east, z south), its street front the south wall at z = deep / 2. */
function box(deep: number) {
  const h = deep / 2, c: [number, number][] = [[-5, -h], [5, -h], [5, h], [-5, h]];
  const walls = c.map((p, i) => { const q = c[(i + 1) % 4]; return {type: 'WallSurface', rings: [[[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 10, q[1]], [p[0], 10, p[1]]]]}; });
  return {surfaces: [...walls, {type: 'RoofSurface', rings: [c.map(p => [p[0], 10, p[1]])]}], nativeRing: c};
}
const tools = () => {
  const parts: {c: string; n: number}[] = [];
  return {parts, b: {add: (g: {getAttribute: (n: string) => {count: number}}, c: string) => parts.push({c, n: g.getAttribute('position').count})} as unknown as BuildingTools};
};
const front = (deep: number, win: ReturnType<typeof shop>): Front => ({tag: 'f', a: [-5, deep / 2], b: [5, deep / 2], n: [0, 1], segs: [{s: [0, 10], bands: [[3.8, 'slate'], [99, 'brick']], wins: [win]}]});
const build = (deep: number, win: ReturnType<typeof shop>) => {
  const t = tools();
  takeRetailBays();
  buildHandBlock(t.b, {src: box(deep), fronts: [front(deep, win)], wall: 'brick', roof: 'slate', ledge: 'stone', setbackAbove: 20, plain: () => true});
  return {parts: t.parts, bays: takeRetailBays()};
};

test('retailBay is shop()\'s cut with no glass, frame or bars: a void lined matt slate, tagged as a void (not the gate glazing colour), 4 m deep by default', () => {
  const w = retailBay(5, 4, [0.1, 3.35]);
  assert.deepEqual({s: w.s, w: w.w, y: w.y}, {s: 5, w: 4, y: [0.1, 3.35]});
  assert.deepEqual(w.o, {depth: 4, cols: 1, edge: 0, back: 'voidLining', reveal: 'voidLining', sill: false});
  assert.deepEqual(w.bay, {});
  assert.equal(w.across, true);
  assert.equal(retailBay(5, 4, undefined, {depth: 1.8, lining: 'bronze'}).o!.depth, 1.8);
  assert.equal(retailBay(5, 4, undefined, {lining: 'bronze'}).o!.reveal, 'bronze');
  assert.equal(shop(5, 4).bay, undefined);
});

test('a shop() build registers no bay and draws glass; a retailBay() build registers one bay and draws no glass', () => {
  const glazed = build(8, shop(5, 4, [0.1, 3.35]));
  assert.equal(glazed.bays.length, 0);
  assert.ok(glazed.parts.some(p => p.c === 'glass'));
  const open = build(8, retailBay(5, 4, [0.1, 3.35]));
  assert.equal(open.parts.some(p => p.c === 'glass'), false);
  assert.ok(open.parts.some(p => p.c === 'slate'));
  assert.equal(open.bays.length, 1);
  const [bay] = open.bays;
  assert.equal(bay.front, 'f');
  assert.deepEqual(bay.s, [3, 7]);
  assert.deepEqual(bay.a.map(v => +v.toFixed(6)), [-2, 4]);
  assert.deepEqual(bay.b.map(v => +v.toFixed(6)), [2, 4]);
  assert.deepEqual(bay.n.map(v => +v.toFixed(6)), [0, 1]);
  assert.deepEqual([bay.y0, bay.y1, bay.depthM, bay.wallCol], [0.1, 3.35, 4, 'slate']);
});

test('the void is clamped 30 cm short of the back wall, never under 30 cm', () => {
  assert.equal(build(3, retailBay(5, 4, [0.1, 3.35])).bays[0].depthM, 2.7);
  assert.equal(clampBayDepth([-2, 0], [2, 0], [0, 1], 0, 3, 4, [{p: [-5, -0.4], q: [5, -0.4], y0: 0, y1: 10}]), 0.3);
  // an obstacle above the bay (a wall standing on the roof) does not clamp it
  assert.equal(clampBayDepth([-2, 0], [2, 0], [0, 1], 0, 3, 4, [{p: [-5, -1], q: [5, -1], y0: 10, y1: 12}]), 4);
});

test('the sidecar: surveyed placement to lng/lat, viewer\'s left to right, pand by footprint, band paint', () => {
  const spec = {id: 'm', surveyed: {anchor: [4.9, 52.37] as [number, number], northOffsetDegrees: 0}};
  // x east, z south at rotation 0
  assert.deepEqual(nativeToEastNorth(spec, [3, 4]).map(v => +v.toFixed(9)), [3, -4]);
  // northOffset 90: mesh +X on bearing 180 (south), +Z on bearing 270 (west)
  const r = nativeToEastNorth({...spec, surveyed: {...spec.surveyed, northOffsetDegrees: 90}}, [1, 2]);
  assert.deepEqual(r.map(v => +v.toFixed(9)), [-2, -1]);
  assert.equal(leftToRight([0, 0], [1, 0], [0, -1]), true);
  assert.equal(leftToRight([1, 0], [0, 0], [0, -1]), false);
  const {bays} = build(8, retailBay(5, 4, [0.1, 3.35]));
  const fp = {bagId: '0363100000000001', extraBagIds: ['0363100000000002'], nativeRings: [[[-5, -4], [0, -4], [0, 4], [-5, 4]], [[0, -4], [5, -4], [5, 4], [0, 4]]]};
  // the bay's middle is on the party line x = 0: its quarter points settle it on the first ring holding one
  assert.equal(pandOfBay(fp, bays[0]).pandId, '0363100000000002');
  assert.equal(pandOfBay(fp, {...bays[0], a: [-4, 4], b: [-1, 4]}).pandId, '0363100000000001');
  // a single-pand model's footprints carry only `nativeRing` (Kinkerstraat 227-263)
  assert.equal(pandOfBay({bagId: '0363100000000003', nativeRing: fp.nativeRings[1]}, bays[0]).pandId, '0363100000000003');
  for (const northOffsetDegrees of [0, 37, -120]) {
    const sp = {...spec, surveyed: {...spec.surveyed, northOffsetDegrees}};
    const {sidecar} = retailBaySidecar(sp, fp, bays, c => ({slate: '#4A525D'} as Record<string, string>)[c]);
    assert.equal(sidecar.schema, 'retail-bays-sidecar-v1');
    const b = sidecar.bays[0];
    assert.equal(b.paint, '#4a525d');
    assert.deepEqual(bayProblems({...b, model: 'm', mode: 'open'}), []);
    // the live layer's edge: 4 m long, its right-hand normal the street side (the native normal, rotated)
    const e = bayEdge(b, {lng: 4.9, lat: 52.37}), N = nativeToEastNorth(sp, [0, 1]);
    assert.ok(Math.abs(e.len - 4) < 0.01, `len ${e.len}`);
    assert.ok(e.nx * N[0] + e.ny * N[1] > 0.999);
  }
  // a measured paint wins over the band
  const painted = build(8, retailBay(5, 4, [0.1, 3.35], {paint: '#ece6da'})).bays;
  assert.equal(retailBaySidecar(spec, fp, painted, () => '#000000').sidecar.bays[0].paint, '#ece6da');
  assert.deepEqual(nativeToLngLat(spec, [0, 0]), [4.9, 52.37]);
});

test('joinBayParts: a sliver of a bay past a party wall joins the bay in the longer part\'s pand; two real parts stay apart', () => {
  const part = (pandId: string, a: P2, b: P2) => ({front: 'w', s: [a[0], b[0]] as [number, number], a, b, n: [0, -1] as P2, y0: 0.1, y1: 3.4, depthM: 4, askedDepthM: 4, wallCol: 'slate' as const, pandId});
  const j = joinBayParts([part('1', [0, 0], [4.7, 0]), part('2', [4.7, 0], [4.78, 0])]);
  assert.equal(j.length, 1);
  assert.equal(j[0].pandId, '1');
  assert.deepEqual(j[0].b, [4.78, 0]);
  const k = joinBayParts([part('1', [0, 0], [0.3, 0]), part('2', [0.3, 0], [4, 0])]);
  assert.equal(k.length, 1);
  assert.equal(k[0].pandId, '2');
  // a bay split evenly over two panden stays two bays, one per pand
  assert.equal(joinBayParts([part('1', [0, 0], [2, 0]), part('2', [2, 0], [4, 0])]).length, 2);
  // houses sharing one front tag, each in its own s, interleave in sort order: a bay's parts still join across another's
  const other = {...part('9', [30, 5], [31.5, 5]), s: [0.5, 2] as [number, number]};
  const m = joinBayParts([part('1', [0, 0], [0.7, 0]), other, part('1', [0.7, 0], [1.5, 0])]);
  assert.equal(m.length, 2);
  assert.deepEqual(m[0].b, [1.5, 0]);
  assert.equal(m[1].pandId, '9');
});

test('faceRetailBay: retailBay()\'s lined void cut into a modern-front-kit face, registered with its plan ends; a landmark footprint\'s `rings` attribute it', async () => {
  const {faceRetailBay} = await import('./hand-block-kit');
  const {face, resetFaces} = await import('./modern-front-kit');
  const {footprintRings} = await import('./retail-bay-sidecar');
  takeRetailBays(); resetFaces();
  const F = face({f: {origin: [10, 0], tangent: [-1, 0], n: [0, -1]}, len: 8}, 0, 3.6, 'frame');
  const added: string[] = [];
  const b = {add: (_g: unknown, c: string) => added.push(c)} as unknown as BuildingTools;
  const bay = faceRetailBay(b, F, 0.5, 7.5, [0.15, 3.05], {front: 'k'});
  assert.deepEqual(F.holes, [{t0: 0.5, t1: 7.5, y0: 0.15, y1: 3.05, depth: 4, back: 'voidLining', reveal: 'voidLining'}]);
  assert.equal(added.length, 0, 'no frame, bars or sill');
  assert.deepEqual({a: bay.a, b: bay.b, n: bay.n, depthM: bay.depthM, wallCol: bay.wallCol, front: bay.front}, {a: [9.5, 0], b: [2.5, 0], n: [0, -1], depthM: 4, wallCol: 'frame', front: 'k'});
  assert.ok(leftToRight([bay.a[0], -bay.a[1]], [bay.b[0], -bay.b[1]], [bay.n[0], -bay.n[1]]), 'viewer\'s left to right in (east, north)');
  assert.deepEqual(takeRetailBays(), [bay]);
  resetFaces();
  // a single-pand landmark footprint: the outer of its `rings` (holes ignored), and nothing for a multi-pand one
  const outer = [[0, 0], [10, 0], [10, 10], [0, 10]], hole = [[4, 4], [6, 4], [6, 6], [4, 6]];
  assert.deepEqual(footprintRings({bagId: '1', rings: [outer, hole]}), [outer]);
  assert.equal(pandOfBay({bagId: '1', rings: [outer, hole]}, {a: [9.5, 0.2], b: [2.5, 0.2], n: [0, -1]}).pandId, '1');
});

test('declareRetailBay registers a bay a bespoke builder cut itself; a bespoke footprint\'s `pands`/`pandNative` attribute it', async () => {
  const {declareRetailBay} = await import('./hand-block-kit');
  const {footprintRings, pandOrder} = await import('./retail-bay-sidecar');
  takeRetailBays();
  const cut = {front: 'galerij', s: [0, 4] as [number, number], a: [0, 0] as P2, b: [4, 0] as P2, n: [0, 1] as P2, y0: 0.1, y1: 4.1, depthM: 4, askedDepthM: 4, wallCol: 'bronze' as const};
  assert.equal(declareRetailBay(cut), cut);
  assert.deepEqual(takeRetailBays(), [cut]);
  assert.deepEqual(takeRetailBays(), [], 'the collector clears');
  const A = [[0, -10], [2, -10], [2, 0], [0, 0]], B = [[2, -10], [4, -10], [4, 0], [2, 0]];
  const fp = {pands: ['a', 'b'], pandNative: {a: A, b: B}, nativeRing: [[0, -10], [4, -10], [4, 0], [0, 0]]};
  assert.deepEqual(pandOrder(fp), ['a', 'b']);
  assert.deepEqual(footprintRings(fp), [A, B]);
  assert.equal(pandOfBay(fp, {a: [2.2, 0], b: [3.8, 0], n: [0, 1]}).pandId, 'b');
});

test('wallInfo: extra vertices along a level top leave the wall a rectangle; a sloped top does not', () => {
  const wall = (ring: number[][]) => ({type: 'WallSurface', rings: [ring]}) as never;
  const flat = wall([[0, 9.2, 0], [0, -0.07, 0], [6.87, -0.06, 0], [6.87, 0.18, 0], [6.87, 9.2, 0], [5.15, 9.2, 0], [3.44, 9.2, 0], [1.72, 9.2, 0]]);
  const slope = wall([[0, 9.2, 0], [0, 0, 0], [6.87, 0, 0], [6.87, 7, 0], [3.44, 8.1, 0]]);
  assert.equal(wallInfo({surfaces: [flat], nativeRing: []}, flat, 0)!.rect, true);
  assert.equal(wallInfo({surfaces: [slope], nativeRing: []}, slope, 0)!.rect, false);
});

test('trimToWall: a door or window a few centimetres out of its wall is trimmed, one further out is left for the cut to refuse', () => {
  const near = (a: number[], b: number[]) => a.forEach((v, k) => assert.ok(Math.abs(v - b[k]) < 1e-9, `${a} is not ${b}`));
  near(trimToWall([0.32, 2.4], 0.3, 13), [0.35, 2.4]);
  near(trimToWall([10.1, 11.8], 0, 11.8), [10.1, 11.75]);
  near(trimToWall([1, 2.5], 0, 13), [1, 2.5]);
  near(trimToWall([0.1, 2.3], 1.4, 13), [0.1, 2.3]);
  near(trimToWall([9.3, 10.8], 0, 10), [9.3, 10.8]);
});

import {isEntrance, isStoopDoor, turnedFront} from './hand-block-kit';
test('turnedFront: a front written right to left is read along its walls, its `s` kept', () => {
  // Kloveniersburgwal 67: written from its right end to its left, facing the canal
  const front = {tag: 'w07-300', a: [-20.22, 8.75], b: [-17.32, 3.73], n: [-0.866, -0.5], segs: []} as unknown as Front;
  const turned = turnedFront(front);
  assert.deepEqual([turned.a, turned.b, turned.n], [front.b, front.a, front.n]);
  assert.equal(turnedFront(turned), turned, 'the right way round: untouched');
});
test('isStoopDoor: a dark opening on a stoop is a door, a tall window beside it is not', () => {
  const door = {y: [2, 5.25] as [number, number], w: 1.1, o: {back: 'dark' as const}};
  assert.ok(!isEntrance(door) && isStoopDoor(door), 'the door of singel-20-34, w05-123, stands on its stoop');
  assert.ok(!isStoopDoor({...door, o: {}}), 'a tall window beside it is no door');
});

test('houseShells hip: the ridge stops short of the hipped end, whose wall ends level at the eaves; absent unchanged', async () => {
  const {houseShells} = await import('./canal-ensemble-kit');
  const c = [[0, 0], [10, 0], [10, 12], [0, 12]];
  const walls = c.map((p, k) => { const q = c[(k + 1) % 4]; return {type: 'WallSurface', rings: [[[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 12, q[1]], [p[0], 12, p[1]]]]}; });
  const surfaces = [...walls, {type: 'RoofSurface', rings: [[[0, 12, 0], [10, 12, 0], [10, 12, 12], [0, 12, 12]]]}];
  const street = {a: [0, 0] as [number, number], n: [0, -1] as [number, number]}, spec = {depth: 12, eaves: 12, ridge: 15, rear: 12};
  const shells = (hip?: {left?: number; right?: number}) => houseShells(surfaces, surfaces.map(() => 0), [c], street, {0: {...spec, ...(hip ? {hip} : {})}}).surfaces;
  const ridgeX = (s: typeof surfaces) => s.filter(q => q.type === 'RoofSurface').flatMap(q => q.rings[0]).filter(p => p[1] > 15 - 1e-6).map(p => p[0]);
  const endTop = (s: typeof surfaces, x: number) => Math.max(...s.filter(q => q.type === 'WallSurface' && q.rings[0].every(p => Math.abs(p[0] - x) < 1e-6)).flatMap(q => q.rings[0].map(p => p[1])));
  // seen from the street (north of the house, looking south) the left end is x = 10
  const left = shells({left: 3});
  assert.ok(Math.abs(Math.max(...ridgeX(left)) - 7) < 1e-6 && Math.min(...ridgeX(left)) < 1e-6, String(ridgeX(left)));
  assert.ok(Math.abs(endTop(left, 10) - 12) < 1e-6 && Math.abs(endTop(left, 0) - 15) < 1e-6);
  const both = shells({left: 3, right: 2});
  assert.ok(Math.abs(Math.min(...ridgeX(both)) - 2) < 1e-6 && Math.abs(endTop(both, 0) - 12) < 1e-6);
  assert.ok(Math.abs(endTop(shells(), 10) - 15) < 1e-6);
});

import {ovalHead} from './hand-block-kit';
test('an oval light: the wall fills the corners of its cut and nothing of the ellipse', () => {
  let area = 0;
  const b = {add: (g: {getAttribute: (n: string) => {array: ArrayLike<number>}}, c: string) => {
    if (c !== 'brick') return;
    const p = Array.from(g.getAttribute('position').array);
    for (let i = 0; i < p.length; i += 9) if (Math.max(...[2, 5, 8].map(k => Math.abs(p[i + k] - 0.002))) < 1e-6) area += ((p[i + 3] - p[i]) * (p[i + 7] - p[i + 1]) - (p[i + 4] - p[i + 1]) * (p[i + 6] - p[i])) / 2;
  }} as unknown as BuildingTools;
  ovalHead(b, {f: {origin: [0, 0], tangent: [1, 0], n: [0, 1]}, len: 4}, 2, 0.6, [1, 1.8], 0.17, 'brick', 'stone', {frame: 'frame'});
  assert.ok(Math.abs(area - (0.48 - 10 * Math.sin(Math.PI / 10) * 0.3 * 0.4)) < 1e-3, String(area));
});
test('a half-round segmental head rises (its feet level with its centre used to turn the arc over)', () => {
  const {left} = segmentalArc(1.4, 2, 2.7, 6);
  assert.ok(left.every(([, y]) => y >= 2 - 1e-9) && Math.abs(left[6][1] - 2.7) < 1e-9);
});

test('sidesFollowFront: the sides of a corner house take its front, the rear and the next house keep the block wall', () => {
  // two houses in a row (x 0..6 and 6..12), fronts on z = 0; the first is ochre, the block's wall brick
  const wall = (a: number[], c: number[]) => ({type: 'WallSurface', rings: [[[a[0], 0, a[1]], [c[0], 0, c[1]], [c[0], 8, c[1]], [a[0], 8, a[1]]]]});
  const house = (x0: number, x1: number) => [wall([x1, 0], [x0, 0]), wall([x0, 0], [x0, 6]), wall([x0, 6], [x1, 6]), wall([x1, 6], [x1, 0])];
  const src = {nativeRing: [[0, 0], [12, 0], [12, 6], [0, 6]], surfaces: [...house(0, 6), ...house(6, 12)], surfacePand: [0, 0, 0, 0, 1, 1, 1, 1]} as unknown as Src;
  const infos = src.surfaces.map((s, i) => wallInfo(src, s, i));
  const n = infos[0]!.f.n as P2;
  const F = {tag: 'f', a: [0, 0], b: [12, 0], n, segs: [{s: [0, 6], bands: [[99, 'ochre']], wins: []}, {s: [6, 12], bands: [[99, 'brick']], wins: []}]} as unknown as Front;
  const owner = new Map(infos.map((w, i) => [i, i === 0 || i === 4 ? {F, s0: i === 0 ? 0 : 6} : null]));
  assert.deepEqual([...sideColours(infos, owner, src.surfacePand!)].sort((a, c) => a[0] - c[0]), [[1, 'ochre'], [3, 'ochre'], [5, 'brick'], [7, 'brick']]);
});
