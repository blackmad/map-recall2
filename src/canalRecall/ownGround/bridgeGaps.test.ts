import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HitIndex, histogram, probeWay, stations, summarise, topClass } from './bridgeGaps.js';
import type { BuiltCell, GroundLayer, PackedMesh } from './groundCell.js';
import { joinVoidEnds, trackHoldStation, TRACK_HOLD_MARGIN_M } from './wayDecks.js';

/** A flat quad [x0, x1] × [y0, y1] at z as a packed mesh. */
function quad(x0: number, x1: number, y0: number, y1: number, z: number): PackedMesh {
  const positions = new Float32Array([x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z]);
  return { positions, normals: new Float32Array(12), uvs: new Float32Array(8), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) };
}
function cell(layers: Partial<Record<GroundLayer, PackedMesh>>): BuiltCell {
  return { key: '0_0', lod: 0, detail: 'full', rect: [-100, -100, 100, 100], layers, mask: null, stats: {} as BuiltCell['stats'] };
}

test('stations run past both ends of the way', () => {
  const st = stations([[0, 0], [10, 0]], 0.5, 2);
  assert.equal(st[0].s, -2);
  assert.ok(Math.abs(st[st.length - 1].s - 12) < 1e-9);
  assert.equal(st.filter(p => p.inWay).length, 21);
  assert.deepEqual([st[0].nx, st[0].ny], [-0, 1]);
});

test('a road the deck top covers reads as a buried gap; a missing stretch as missing', () => {
  // Asphalt from x = -5 to 4 and 6 to 15 at z 1; the deck top over 3..7 at z 1.5; land everywhere at z 0.9.
  const c = cell({ land: quad(-20, 30, -10, 10, 0.9), asphalt: { ...quad(-5, 4, -3, 3, 1) }, deckTop: quad(3, 7, -3, 3, 1.5) });
  const c2 = cell({ asphalt: quad(6, 15, -3, 3, 1) });
  const index = new HitIndex([c, c2], 2);
  assert.equal(index.at(5, 0)[0].layer, 'deckTop');
  assert.equal(topClass('deckTop'), 'deck');
  assert.equal(topClass(null), 'hole');
  const { samples } = probeWay(index, [[0, 0], [10, 0]], 2, () => 1, (x) => (x >= 3 && x <= 7 ? 'BRU0001' : null), { approachM: 2, stepM: 0.5, lateral: [0] });
  const sum = summarise(samples, 2, 0.5, [0]);
  // x in [3, 7] shows the deck (9 samples: 3.0 .. 7.0); 3..4 and 6..7 bury asphalt (edges inclusive), 4.5..5.5 has none.
  assert.equal(sum.shows.deck, 9);
  assert.equal(sum.causes.buried, 6);
  assert.equal(sum.causes.missing, 3);
  assert.equal(sum.onDeck, 9);
  assert.equal(sum.centreGapM, 4.5);
  assert.ok(Math.abs(sum.maxStepM - 0.5) < 1e-6);
});

test('histogram bins are half-open with an open last bin', () => {
  assert.deepEqual(histogram([0, 0.4, 1, 5, 100], [0, 1, 4]).map(b => b.count), [2, 1, 2]);
});

// ------------------------------------------------------------------ the fix (bridgeGaps)
import { edgesBox, surveyDeckCaps, surveyDeckEdges, EDGE_NO_OUTLINE_M } from './bridgeGaps.js';
import { GroundSurface, type DeckSurface } from './surface.js';
import { deckShare } from './roadSurfaces.js';
import type { DeckProfile } from '../elevation/bridgeDeck.js';

/** A straight deck along +x from 0 to 20 m (stations every 0.5 m), half-width 3, span 4..16, left = +y. */
function deck(sides?: [number, number]): DeckProfile {
  const n = 41, x = new Float64Array(n), y = new Float64Array(n), s = new Float64Array(n), h = new Float64Array(n), hw = new Float64Array(n).fill(3);
  for (let i = 0; i < n; i++) { x[i] = i * 0.5; s[i] = i * 0.5; }
  return { id: 'BRU9999', name: 't', family: 'steel-deck', x, y, s, h, halfWidth: hw, water: [6, 14], deck: [4, 16], bbox: [0, -3, 20, 3], ...(sides ? { sides } : {}) };
}

test('survey edges: the deck reaches the deck-level polygons, capped by the outline, only over its span', () => {
  const onDeck = (x: number, y: number) => x >= 3 && x <= 17 && y >= -2 && y <= 7;
  const free = surveyDeckEdges(deck(), onDeck)!;
  assert.equal(free.left[20], 3 + EDGE_NO_OUTLINE_M, 'no outline side: at most half-width + 2 m');
  assert.equal(free.right[20], 3, 'never narrower than the half-width');
  assert.equal(free.left[0], 3, 'the approach keeps its half-width');
  const wide = surveyDeckEdges(deck([9, 3]), onDeck)!;
  assert.equal(wide.left[20], 7.25, 'the last deck-level point plus half a step');
  assert.equal(surveyDeckEdges(deck([9, 3]), (x, y) => Math.abs(y) <= 3), null, 'a survey no wider than the deck leaves it as it was');
  assert.deepEqual(edgesBox(deck(), wide), [-4.25, -7.25, 24.25, 7.25]);
});

test('the riding surface and the footprint read the edges on their side', () => {
  const p = deck([9, 3]), edges = surveyDeckEdges(p, (x, y) => y >= -2 && y <= 7)!;
  const d: DeckSurface = { profile: { ...p, edges }, z: new Float64Array(41).fill(1), ends: [0, 0], span: [4, 16], ease: [2.5, 2.5] };
  assert.equal(GroundSurface.locate(d, 10, 6).halfWidth, 7.25, 'left of the line: the left edge');
  assert.equal(GroundSurface.locate(d, 10, -5).halfWidth, 3, 'right of the line: the half-width');
  const ring = GroundSurface.footprint(d);
  assert.equal(Math.max(...ring.map(q => q[1])), 7.25);
  assert.equal(Math.min(...ring.map(q => q[1])), -3);
  const plain: DeckSurface = { ...d, profile: p };
  assert.equal(GroundSurface.locate(plain, 10, 6).halfWidth, 3, 'without edges: unchanged');
});

test('a deck polygon half on a deck is drawn, without its triangles over a ground polygon', () => {
  // Two triangles of a 10 x 10 square: the left one (centroid x < 5) on the deck, the right one over a ground polygon.
  const flat = [0, 0, 10, 0, 10, 10, 0, 10], tris = [0, 2, 3, 0, 1, 2];
  const onDeck = (x: number) => x < 5, overGround = (x: number) => x >= 5;
  assert.deepEqual(deckShare(flat, tris, onDeck, overGround), [0, 2, 3]);
  assert.equal(deckShare(flat, tris, () => false, () => false), null, 'off every deck: not drawn');
});

test('passesUnder: a dry way deck standing clear of the ground over a street; a slanted street under its edge counts, a ramp near the ground does not', async () => {
  const { passesUnder } = await import('./wayDecks.js');
  const n = 41, arr = (f: (i: number) => number) => Float64Array.from({ length: n }, (_, i) => f(i));
  const line = { x: arr(i => i * 3), y: arr(() => 0), s: arr(i => i * 3), h: arr(() => 0), halfWidth: arr(() => 6), deck: [6, 114] as [number, number] };
  // Banks at level 5, open ground at 0 between 30 and 60, a dip of 1 m only at 90..102.
  const ground = (x: number) => (x >= 30 && x <= 60 ? 0 : x >= 90 && x <= 102 ? 4 : 5);
  assert.deepEqual(passesUnder(line, ground, x => x >= 42 && x <= 48, [45]), [[30, 60]], 'runs on as far as the deck is clear');
  assert.deepEqual(passesUnder(line, ground, (x, y) => x >= 42 && x <= 48 && y > 4, [45]), [[30, 60]], 'a street under the edge only');
  assert.deepEqual(passesUnder(line, ground, x => x >= 90 && x <= 102, [96]), [], 'a ramp 1 m over the ground is its own road');
  assert.deepEqual(passesUnder(line, ground, () => false, [45]), [], 'open ground with no street');
  assert.deepEqual(passesUnder(line, ground, x => x >= 42 && x <= 48, [100]), [], 'the road\'s own approach: no street crosses');
});

test('a dry way deck over streets is a slab: nothing of it stands in the street, at the spans or past them', async () => {
  const { measuredDeckBody } = await import('./decks.js');
  // 60 m long, 24 m wide, 6 m over flat land; the centre line has a street under it at 10..50 only.
  const n = 121, arr = (f: (i: number) => number) => Float64Array.from({ length: n }, (_, i) => f(i));
  const deck = (registered: boolean) => ({ profile: { id: 'OSM1', name: 'motorway', family: 'dry-way-deck', x: arr(i => i / 2), y: arr(() => 0), s: arr(i => i / 2), h: arr(() => 6), halfWidth: arr(() => 12), water: null, deck: [0, 60], bbox: [0, -12, 60, 12], under: [[10, 50]], ...(registered ? { registered } : {}) }, z: arr(() => 6), span: [0, 60], ends: [6, 6] }) as never;
  const lowest = (registered: boolean) => { const p = measuredDeckBody(deck(registered), () => 0, () => false, -1.77, () => 6).positions; let z = Infinity; for (let i = 2; i < p.length; i += 3) z = Math.min(z, p[i]); return z; };
  assert.ok(lowest(false) > 3, `the slab's lowest point is ${lowest(false).toFixed(2)} m over the street`);
  assert.ok(lowest(true) > 3, `a registered dry deck over streets is a slab too: ${lowest(true).toFixed(2)} m`);
});

test('dryWayDeckProfile: a deck over the dry run, ends open, no water, a claim inside keeps it off', async () => {
  const { dryWayDeckProfile } = await import('./wayDecks.js');
  const w = { id: 1, name: 'busway', points: [[0, 0], [60, 0]] as [number, number][], halfWidth: 3 };
  const dry = (x: number) => x >= 10;
  const p = dryWayDeckProfile(w, dry, () => false);
  assert.ok(p, 'a deck');
  assert.equal(p!.id, 'OSM1');
  assert.equal(p!.water, null);
  // the run reaches the way's end (open end: a bus station deck carries on past it)
  assert.ok(p!.deck[1] >= 59, `deck to the end: ${p!.deck}`);
  assert.equal(dryWayDeckProfile(w, dry, (x) => x > 30 && x < 32), null);
});

test('survey edges stop at ground-level survey and reach farther with capM (dry way decks)', () => {
  const onDeck = (x: number, y: number) => x >= 3 && x <= 17 && y >= -2 && y <= 15;
  const stopped = surveyDeckEdges(deck([12, 3]), onDeck, (x, y) => y > 5)!;
  assert.equal(stopped.left[20], 5.25, 'the walk stops where the survey says ground');
  assert.equal(surveyDeckEdges(deck(), onDeck)!.left[20], 3 + EDGE_NO_OUTLINE_M, 'no outline: capped at half-width + 2 m');
  assert.equal(surveyDeckEdges(deck(), onDeck, undefined, 20)!.left[20], 15.25, 'capM: out to the polygon');
});

test('narrowOnSurvey: the bridge under a narrowed deck is a road bridge still, not a footbridge (Hoogoorddreef 457960793)', async () => {
  const { dryWayDeckProfile, narrowOnSurvey, DRY_CORE_HALF_M } = await import('./wayDecks.js');
  const { measuredDeckBody } = await import('./decks.js');
  const make = () => { const p = dryWayDeckProfile({ id: 9, name: 'dreef', points: [[0, 0], [60, 0]] as [number, number][], halfWidth: 5.5 }, () => true, () => false)!; p.under = [[5, 55]]; return p; };
  const kind = (p: ReturnType<typeof make>) => { const info: { kind: string }[] = []; measuredDeckBody({ profile: p, z: Float64Array.from(p.s, () => 5), ends: [5, 5], span: [0, p.s.length - 1], ease: [2.5, 2.5] }, () => 0, () => false, -1, undefined, info as never); return info[0].kind; };
  const whole = make(), narrowed = make();
  narrowOnSurvey(narrowed, () => true);
  assert.ok(narrowed.halfWidth.every(h => h === DRY_CORE_HALF_M) && narrowed.roadHalfWidth!.every(h => h === 5.5));
  assert.equal(kind(whole), 'girder');
  assert.equal(kind(narrowed), 'girder', 'a road bridge, not a 3 m footbridge');
});

test('narrowDryDeck: a dry way deck keeps a core half-width so the survey polygon, not the OSM width, sets the sides (Ringweg-Zuid 7381715)', async () => {
  const { dryWayDeckProfile, narrowDryDeck, DRY_CORE_HALF_M } = await import('./wayDecks.js');
  const wide = dryWayDeckProfile({ id: 7, name: 'ring', points: [[0, 0], [60, 0]] as [number, number][], halfWidth: 10 }, () => true, () => false)!;
  narrowDryDeck(wide);
  assert.ok(wide.halfWidth.every(h => h === DRY_CORE_HALF_M), 'narrowed to the core');
  assert.equal(wide.sides, undefined);
  assert.ok(wide.bbox[3] - wide.bbox[1] <= 2 * DRY_CORE_HALF_M + 1e-9, 'the box shrinks with it');
  // surveyDeckEdges then walks out from the core: it stops at ground-level road (y > 5) instead of the OSM half-width of 10
  const edges = surveyDeckEdges(wide, (x, y) => y >= -2 && y <= 5, (x, y) => y > 5, 20)!;
  assert.ok(edges.left[40] > 4.5 && edges.left[40] <= 5.5, `left edge ${edges.left[40]}`);
  const narrow = dryWayDeckProfile({ id: 8, name: 'busway', points: [[0, 0], [60, 0]] as [number, number][], halfWidth: 1 }, () => true, () => false)!;
  narrowDryDeck(narrow);
  assert.ok(narrow.halfWidth.every(h => h === 1), 'a narrower way is left alone');
});

test('survey caps: a half-width far past the deck polygons over open water is capped there (Rijckerbrug BRU0167, 8b91c88c)', () => {
  const p = deck(), wide = { ...p, halfWidth: new Float64Array(41).fill(9) };
  // Deck polygons reach 3 m right of the line and 9 m left; nothing surveyed beyond on the right (water); a quay polygon
  // beyond 3 m at the span's last metre (s 15.5..16).
  const onDeck = (x: number, y: number) => y >= -3 && y <= 9;
  const surveyed = (x: number, y: number) => onDeck(x, y) || (x >= 15.5 && y < -3);
  const caps = surveyDeckCaps(wide, onDeck, surveyed)!;
  assert.equal(caps.right[20], 3.5, 'the last deck-level point plus a step');
  assert.equal(caps.left[20], Infinity, 'the left side reaches its half-width: no cap');
  assert.equal(caps.right[32], 3.5, 'a span end whose outside meets the quay takes the neighbours\' cap');
  assert.equal(caps.right[0], Infinity, 'off the span: no cap');
  assert.equal(surveyDeckCaps(wide, (x, y) => Math.abs(y) <= 8, (x, y) => Math.abs(y) <= 8), null, 'a survey within CAP_MIN_M of the half-width: no caps');
  assert.equal(surveyDeckCaps(wide, onDeck, () => true), null, 'surveyed beyond everywhere (no open water): no caps');
});

test('survey caps: no cap where deck-level survey lies farther out within the half-width (two bridges on one profile, BRU0420)', () => {
  const p = { ...deck(), halfWidth: new Float64Array(41).fill(12) };
  const onDeck = (x: number, y: number) => (y >= -3 && y <= 3) || (y <= -8 && y >= -11.5);
  const caps = surveyDeckCaps(p, onDeck, onDeck)!;
  assert.equal(caps.right[20], Infinity, 'the second bridge 5 m beyond the water gap: the right side keeps its half-width');
  assert.equal(caps.left[20], 3.5, 'nothing farther out on the left: capped');
});

test('locate on a long profile (the block index) returns exactly what the full scan does', () => {
  // The pre-index loop, verbatim: the first segment at the minimum squared distance.
  const scan = (p: DeckSurface['profile'], x: number, y: number) => {
    let best = Infinity, bi = 0, bt = 0;
    for (let i = 0; i + 1 < p.x.length; i++) {
      const ax = p.x[i], ay = p.y[i], dx = p.x[i + 1] - ax, dy = p.y[i + 1] - ay, len2 = dx * dx + dy * dy || 1e-9;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
      const ex = ax + dx * t - x, ey = ay + dy * t - y, d2 = ex * ex + ey * ey;
      if (d2 < best) { best = d2; bi = i; bt = t; }
    }
    const n = p.x.length, lerp = (a: Float64Array) => a[bi] + (a[Math.min(n - 1, bi + 1)] - a[bi]) * bt;
    return { s: lerp(p.s), z: lerp(p.h), lateral: Math.sqrt(best) };
  };
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  // A 3 km viaduct that winds back on itself (equidistant segments: ties), with repeated stations (zero-length segments)
  // and a straight run (exact ties at its vertices), plus a short profile under the index threshold.
  for (const n of [4660, 1000, 129, 60]) {
    const x = new Float64Array(n), y = new Float64Array(n), s = new Float64Array(n), h = new Float64Array(n), hw = new Float64Array(n).fill(4);
    for (let i = 0; i < n; i++) {
      const a = i * 0.004;
      x[i] = i < 300 ? i * 0.5 - 4000 : 600 * Math.cos(a) - 3000; y[i] = i < 300 ? 3000 : 400 * Math.sin(2 * a) + 3000;
      if (i % 53 === 1 && i > 0) { x[i] = x[i - 1]; y[i] = y[i - 1]; }
      s[i] = i; h[i] = rnd() * 5;
    }
    const p = { id: 'L', name: 'long', family: 'dry-way-deck', x, y, s, h, halfWidth: hw, water: null, deck: [0, n - 1], bbox: [-5000, 2000, -2000, 4000] } as DeckSurface['profile'];
    const d: DeckSurface = { profile: p, z: h, ends: [0, 0], span: [-1, n], ease: [2.5, 2.5] };
    const pts: [number, number][] = [[NaN, 3000], [Infinity, 0], [-3000, 3000], [x[150], y[150] + 2], [x[150] + 0.25, 2990], [x[7], y[7]]];
    for (let k = 0; k < 4000; k++) pts.push(k % 2 ? [-3700 + rnd() * 1400, 2500 + rnd() * 1000] : [x[k % n] + (rnd() - 0.5) * 20, y[k % n] + (rnd() - 0.5) * 20]);
    for (const [px, py] of pts) {
      const a = GroundSurface.locate(d, px, py), b = scan(p, px, py);
      assert.ok(Object.is(a.s, b.s) && Object.is(a.z, b.z) && Object.is(a.lateral, b.lateral), `n ${n} at ${px},${py}: ${a.s}/${b.s} ${a.lateral}/${b.lateral}`);
    }
  }
});

test('survey edges cross a median inside the half-width (lane F1b, Ringweg-Noord OSM 7376770): median on, else the walk stops', () => {
  // A bundled way deck on a 4 m median: its carriageways' deck polygons start 2 m either side of the line and reach 8 m.
  const p = { ...deck([8.5, 8.5]), halfWidth: new Float64Array(41).fill(6) };
  const onDeck = (x: number, y: number) => x >= 3 && x <= 17 && Math.abs(y) >= 2 && Math.abs(y) <= 8;
  assert.equal(surveyDeckEdges(p, onDeck), null, 'before: the walk ends in the median, the sides keep the half-width');
  const e = surveyDeckEdges(p, onDeck, undefined, 0, true)!;
  assert.equal(e.left[20], 8.25, 'median: on to the outer carriageway\'s edge');
  assert.equal(e.right[20], 8.25);
  // A gap past the half-width still ends the walk (a second bridge beside this one is not this deck).
  const far = (x: number, y: number) => x >= 3 && x <= 17 && (Math.abs(y) <= 5 || (y >= 8 && y <= 9));
  assert.equal(surveyDeckEdges({ ...deck([10, 10]), halfWidth: new Float64Array(41).fill(5) }, far, undefined, 0, true)?.left[20] ?? 5, 5.25 > 5 + 0.3 ? 5.25 : 5);
});

test('survey caps smoothed (lane F1b): a pier bay and a short capped run go, a narrowing tapers (BRU0407, BRU0299, BRU0415)', () => {
  const wide = { ...deck(), halfWidth: new Float64Array(41).fill(9) }, open = () => false;
  // BRU0407: deck polygons to 4 m on the right, a 1.5 m bay to 5.5 m over s 9..10.5 (a lamp pier).
  const bay = (x: number, y: number) => y <= 9 && y >= (x >= 9 && x <= 10.5 ? -5.5 : -4);
  const raw = surveyDeckCaps(wide, bay, (x, y) => bay(x, y) || open())!, smooth = surveyDeckCaps(wide, bay, bay, true)!;
  assert.equal(raw.right[20], 6, 'before: the bay steps the cap out');
  assert.equal(smooth.right[20], 4.5, 'smoothed: the cap runs straight past the bay');
  // BRU0299: a capped run of 2 m (s 9..11) in an uncapped deck: gone.
  const shortRun = (x: number, y: number) => y <= 9 && y >= (x >= 9 && x <= 11 ? -4 : -9);
  assert.equal(surveyDeckCaps(wide, shortRun, shortRun, true), null, 'a capped run shorter than CAP_SMOOTH_M: no caps');
  // BRU0415: capped from s 10 on: the cap eases in at CAP_TAPER before it.
  const narrowing = (x: number, y: number) => y <= 9 && y >= (x >= 10 ? -4 : -9);
  const t = surveyDeckCaps(wide, narrowing, narrowing, true)!;
  assert.equal(t.right[24], 4.5, 'capped');
  for (let i = 9; i < 24; i++) assert.ok(t.right[i] - t.right[i + 1] <= 0.5 * 0.5 + 1e-9, `no step steeper than the taper at ${i}`);
});

import { approachSides, holeCarry } from './bridgeGaps.js';
test('holeCarry: the deck\'s own road at ground level running on from the deck end keeps the lift; a path crossing under does not (Ringweg-Noord 7376770, Lelylaan)', () => {
  // A straight deck along +x, stations every 0.5 m, 10 m half-width; the hole range [6, 34] from the deck start.
  const n = 81, x = Float64Array.from({ length: n }, (_, i) => i * 0.5), y = new Float64Array(n), s = Float64Array.from(x), halfWidth = new Float64Array(n).fill(10);
  const p = { x, y, s, halfWidth, deck: [6, 40] as [number, number], water: [34, 39] as [number, number], under: [[6, 34]] as [number, number][] };
  // The road line deck-level from the deck end (Lelylaan 7382981): nothing carried.
  assert.equal(holeCarry(p, (px, py) => Math.abs(py) > 8 && px < 20), undefined);
  // The road line ground-level to x 10, a verge at y -9 to x 16 (7376770's far verge), a path crossing under at x 20-22.
  const ground = (px: number, py: number) => (px <= 10) || (py <= -8.5 && px <= 16) || (px >= 20 && px <= 22);
  const c = holeCarry(p, ground)!;
  const col = (t: number) => c.cols.findIndex(v => v === t);
  assert.equal(c.lo[col(0)], 10);
  assert.equal(c.lo[col(5)], 10);
  assert.equal(c.lo[col(-9)], 16);
  assert.equal(c.lo[col(-10)], 16);
  // The crossing path is not connected to the deck end: no column reaches it.
  assert.ok([...c.lo].every(v => v < 20));
  assert.ok([...c.hi].every(v => v === Infinity));
  assert.equal(holeCarry({ ...p, under: undefined }, () => true), undefined);
});

test('holeCarry crossers: a street the survey draws continuous with the approach but crossing under the deck stops the carry short of it (Provincialeweg 7040533, Weesperstraat)', () => {
  const n = 81, x = Float64Array.from({ length: n }, (_, i) => i * 0.5), y = new Float64Array(n), s = Float64Array.from(x), halfWidth = new Float64Array(n).fill(10);
  const p = { x, y, s, halfWidth, deck: [6, 40] as [number, number], water: [34, 39] as [number, number], under: [[6, 34]] as [number, number][] };
  // Ground-level survey over the whole range (the approach and a quay street under the deck at x 18, one sheet).
  const all = () => true;
  assert.ok([...holeCarry(p, all)!.lo].every(v => v === 34));
  // The quay street's OSM line crosses the road line at x 18: the carry stops HOLE_CARRY_CROSS_M (5 m) short of it.
  const quay: [number, number][] = [[18, -20], [18, 20]];
  const c = holeCarry(p, all, [quay])!;
  assert.ok([...c.lo].every(v => v === 13), `lo ${[...new Set(c.lo)]}`);
  // A line along the road (the approach's own way) is not a crosser.
  assert.ok([...holeCarry(p, all, [[[0, 0.5], [40, 0.5]]])!.lo].every(v => v === 34));
  // A crosser at the land end leaves nothing carried.
  assert.equal(holeCarry(p, all, [[[8, -20], [8, 20]]]), undefined);
});

test('holeCarry on a registered deck: the hole range over the whole stretch carries both approaches, each to the end of its own survey (Ringweg-Zuid 7381715)', () => {
  // The stretch [6, 34] under a deck from s = 0 to 40; the survey's road is ground-level to x 12 and from x 28 (the viaduct
  // between), a path crosses under at x 16 and another at x 24.
  const n = 81, x = Float64Array.from({ length: n }, (_, i) => i * 0.5), y = new Float64Array(n), s = Float64Array.from(x), halfWidth = new Float64Array(n).fill(4);
  const p = { x, y, s, halfWidth, deck: [6, 34] as [number, number], water: null, under: [[6, 34]] as [number, number][] };
  const ground = (px: number) => px <= 12 || px >= 28, paths: [number, number][][] = [[[16, -20], [16, 20]], [[24, -20], [24, 20]]];
  const free = holeCarry(p, ground, [], true)!;
  assert.ok([...free.lo].every(v => v === 12) && [...free.hi].every(v => v === 28), 'both ends');
  // 5 m short of the path lies inside the approach's own survey: it runs on to that survey's end.
  const c = holeCarry(p, ground, paths, true)!;
  assert.ok([...c.lo].every(v => v === 12), `lo ${[...new Set(c.lo)]}`);
  assert.ok([...c.hi].every(v => v === 28), `hi ${[...new Set(c.hi)]}`);
  // Without `approaches` the far end stays as it was; where the survey runs on under the path as one sheet it stops short of it.
  const plain = holeCarry(p, ground, paths)!;
  assert.ok([...plain.lo].every(v => v === 11) && [...plain.hi].every(v => v === Infinity));
  assert.ok([...holeCarry(p, () => true, paths, true)!.lo].every(v => v === 11));
});

test('approachSides: the approach is lifted as wide as the deck it runs onto, and drawn no wider than its paving (Ringweg-Zuid 7381715)', () => {
  const n = 81, x = Float64Array.from({ length: n }, (_, i) => i * 0.5), y = new Float64Array(n), s = Float64Array.from(x), halfWidth = new Float64Array(n).fill(10);
  // On the structure from x 10: 8 m wide on the left, 14 m on the right.
  const edges = { left: Float64Array.from(x, v => (v >= 10 ? 8 : 10)), right: Float64Array.from(x, v => (v >= 10 ? 14 : 10)) };
  const p = { x, y, s, halfWidth, edges, deck: [0, 40] as [number, number] };
  const on = (px: number) => px >= 10, paved = (px: number, py: number) => px < 10 && py <= 6 && py >= -13;
  const r = approachSides(p, on, paved)!;
  assert.deepEqual([r.edges.left[4], r.edges.right[4], r.caps.left[4], r.caps.right[4]], [10, 13.25, 6.25, 13.25]);
  assert.deepEqual([r.edges.left[40], r.edges.right[40], r.caps.left[40], r.caps.right[40]], [8, 14, 8, 14], 'the structure keeps its sides');
  // Another deck's half stops it past the way's own width.
  assert.equal(approachSides(p, on, paved, (_x, py) => py < -11)!.edges.right[4], 11.25);
  assert.equal(approachSides(p, () => true, paved), null, 'no approach');
});

test('trackHoldStation: the hold ends past the last track toward the void end, null with no track under the deck', () => {
  // Lane ground-rail-ends 2026-12-18: a deck held at its solid end's level all the way to its void end stood as a cliff
  // over the carriageway beyond (Westrandweg 254282339); it holds only over the tracks and drops past them.
  const n = 41, p = { x: Float64Array.from({ length: n }, (_, i) => i * 2), y: new Float64Array(n), s: Float64Array.from({ length: n }, (_, i) => i * 2), halfWidth: new Float64Array(n).fill(4) };
  const tracks: [number, number][][] = [[[30, -20], [30, 20]], [[44, -20], [44, 20]]];
  // Void at the start: the hold reaches back to the first track's reach (30 - 4 - 2 = 24) less the margin.
  assert.equal(trackHoldStation(p, tracks, true), 24 - TRACK_HOLD_MARGIN_M);
  // Void at the end: past the last track's reach (44 + 4 + 2 = 50) plus the margin.
  assert.equal(trackHoldStation(p, tracks, false), 50 + TRACK_HOLD_MARGIN_M);
  assert.equal(trackHoldStation(p, [[[200, -20], [200, 20]]], true), null);
});

test('joinVoidEnds: two pieces whose void ends meet stand at the higher solid level; a lone void end is left alone', () => {
  // Lane ground-rail-ends 2026-12-18: the A10 Oost's two pieces over the IJburg tram (7039970 / 866749025) each dropped
  // into the void at their shared end, a 5 m deep V.
  const piece = (x0: number, x1: number, voidEnds: [boolean, boolean]) => ({ x: Float64Array.from([x0, (x0 + x1) / 2, x1]), y: new Float64Array(3), voidEnds }) as unknown as DeckProfile;
  const a = piece(0, 20, [false, true]), b = piece(21, 40, [true, false]), c = piece(100, 120, [false, true]);
  const ground = (x: number) => (x < 10 ? 4.1 : x > 30 && x < 50 ? 4.2 : -1);
  assert.equal(joinVoidEnds([a, b, c], ground), 2);
  assert.equal(a.voidJoinZ, 4.2);
  assert.equal(b.voidJoinZ, 4.2);
  assert.equal(c.voidJoinZ, undefined);
});

test('passesUnder: hysteresis keeps mid-span dips continuous (Sloterdijk OSM444753000, Hasseltweg OSM474659915), extends to joined void ends (Ringweg-Oost OSM7039970/OSM866749025), and reads widened edges', async () => {
  const { passesUnder, deckLines, PASS_CLEAR_M } = await import('./wayDecks.js');
  const n = 41, arr = (f: (i: number) => number) => Float64Array.from({ length: n }, (_, i) => f(i));
  const base = { x: arr(i => i * 2), y: arr(() => 0), s: arr(i => i * 2), h: arr(() => 0), halfWidth: arr(() => 1.5), deck: [4, 76] as [number, number] };
  // Mid-span AHN dip: deck at z=3, ground at 0.5 at ends of span and rises to 1.6 in the middle (clearance 1.4 m < PASS_CLEAR_M, >= PASS_EXTEND_M).
  const dipGround = (x: number) => (x < 6 || x > 74 ? 3 : x >= 30 && x <= 50 ? 1.6 : 0.5);
  assert.deepEqual(passesUnder(base, dipGround, x => x >= 10 && x <= 70, [20, 60]), [[6, 74]], 'mid-span dip stays one continuous under range');
  assert.ok(passesUnder(base, dipGround, x => x >= 10 && x <= 70, [20, 60], PASS_CLEAR_M).every(([a, b]) => b - a < 68), 'a deck in PASS_NO_EXTEND stops where it is too low to pass under');
  // Joined void end at s=0 (voidJoinZ=4, deck[0]=4 before addDeck extends it): under runs all the way to s=0, and widened edges (12 m) detect a street under the edge.
  const joined = {
    ...base,
    voidEnds: [true, false] as [boolean, boolean],
    voidJoinZ: 4,
    edges: { left: arr(() => 12), right: arr(() => 12) },
  };
  const joinGround = (x: number) => (x > 74 ? 4 : -1);
  assert.deepEqual(passesUnder(joined, joinGround, (x, y) => x >= 0 && x <= 40 && y > 8, [20]), [[0, 74]], 'extends to joined void end s=0 and samples widened edges');
  // deckLines uses widened edges when present.
  const lines = deckLines(joined);
  assert.equal(lines[1].y[10], 12);
  assert.equal(lines[2].y[10], -12);
});

test('ring-road dry-way-deck ground heave regressions: Ringweg-West, Ringweg-Oost, Klimopbrug, Sloterdijk, Hasseltweg', async () => {
  const { readFileSync } = await import('node:fs');
  const { gunzipSync } = await import('node:zlib');
  const { GroundStore, toLocal } = await import('./groundStore.js');
  const read = async (p: string) => {
    const b = readFileSync(`public/data/extracts/amsterdam/${p}`);
    return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b);
  };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();

  const checkDecks = async (lng: number, lat: number, expected: readonly { id: string; maxGapM?: number; startAtZero?: boolean }[]) => {
    const [x, y] = toLocal(lng, lat);
    const input = await store.cellInput(store.cellAt(x, y), 0);
    for (const exp of expected) {
      const d = input.decks.find(dk => dk.profile.id === exp.id);
      assert.ok(d, `expected deck ${exp.id} near ${lng},${lat}`);
      assert.ok(d.profile.under && d.profile.under.length > 0, `${exp.id} must have under ranges`);
      assert.equal(d.profile.underCarry, undefined, `${exp.id} (non-registered dry deck) must not undo under via holeCarry`);
      if (exp.startAtZero) assert.equal(d.profile.under[0][0], 0, `${exp.id} joined void end must start under at s=0`);
      if (exp.maxGapM !== undefined) {
        const covered = d.profile.under.reduce((sum, [a, b]) => sum + (b - a), 0);
        const spanRange = d.profile.registered && d.profile.wayEnds?.length ? d.profile.wayEnds[0] : d.profile.deck;
        const span = spanRange[1] - spanRange[0];
        assert.ok(span - covered <= exp.maxGapM, `${exp.id} uncovered span ${(span - covered).toFixed(1)} m > ${exp.maxGapM} m`);
      }
    }
  };

  // Ringweg-West (4.85585, 52.40615): OSM293658313 spans railway tracks beside OSM75922269.
  await checkDecks(4.85585, 52.40615, [{ id: 'OSM293658313', maxGapM: 3 }, { id: 'OSM75922269', maxGapM: 3 }]);
  // Ringweg-Oost (4.97235, 52.36745): auto-ringweg-oost-4914-289 registered deck OSM7039970 (covers 7039970 + 866749025 via decksOverFloors).
  await checkDecks(4.97235, 52.36745, [{ id: 'OSM7039970', maxGapM: 3 }]);
  // Klimopbrug (4.92298, 52.39307): OSM459171056 extends to embankment without a 2 m cliff or holeCarry heave.
  await checkDecks(4.92298, 52.39307, [{ id: 'OSM459171056', maxGapM: 2 }]);
  // Sloterdijk (4.83880, 52.38770): OSM444753000 stays under across the full viaduct instead of cutting off at s=40.9 m.
  await checkDecks(4.83880, 52.38770, [{ id: 'OSM282727041', maxGapM: 4 }, { id: 'OSM444753000', maxGapM: 4 }]);
  // Johan van Hasseltweg over Nieuwe Leeuwarderweg (4.91975, 52.38945): continuous under across all viaduct decks.
  await checkDecks(4.91975, 52.38945, [
    { id: 'OSM1320806632' },
    { id: 'OSM474659913', maxGapM: 2 },
    { id: 'OSM474659915', maxGapM: 2 },
    { id: 'OSM604753320', maxGapM: 2 },
    { id: 'OSM891804674', maxGapM: 2 },
    { id: 'OSM891804675', startAtZero: true, maxGapM: 2 },
  ]);
});

test('embankmentRelief: holds the embankment level up to the bridge, falls off beside it, sinks under the deck, and only ever raises', async () => {
  const { BANK_RUN, embankmentRelief, UNDER_SINK_M } = await import('./embankment.js');
  const { fromLocal } = await import('./groundStore.js');
  const at = (x: number, y: number) => fromLocal(x, y) as [number, number];
  // The survey climbs from 0 m at the bridge's end (x = 0) to 6 m at x = 20.
  const survey = (x: number) => Math.max(0, Math.min(6, x * 0.3));
  const strip = { id: 'a', pts: [at(0, 0), at(20, 0)], nap: [6, 6], l: 5, r: 5, br: 0 };
  const z = embankmentRelief(survey, 0, [strip]), near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.02, `${a} ~ ${b}`);
  near(z(1, 0), 6); near(z(1, 4.9), 6);
  near(z(-1, 0), 0); // in front of it: the street under the bridge
  near(z(1, 8), 6 - 3 / BANK_RUN); // the bank on its left
  near(z(1, -5.5), 0.3); // none on its right, where a path runs
  near(z(19, 10), 5.7); // never lowered
  // The deck's edge at a slant: 2 m behind the first point in the middle, 1 m more for every 2 m to the left.
  const slant = embankmentRelief(survey, 0, [{ ...strip, f: [2, 0.5] }]);
  near(slant(1, 0), 0.3); near(slant(2.5, 0), 6); near(slant(3, 4), 0.9); near(slant(4.5, 4), 6); near(slant(0.5, -4), 6);
  // Under the deck (to 3 m back) the raised ground lies lower than the road on it.
  const under = embankmentRelief(survey, 0, [{ ...strip, e: [3, 0] }]);
  near(under(1, 0), 6 - UNDER_SINK_M); near(under(3, 0), 6);
  // Two points on one spot (Ringweg-Oost, 2026-12-20) raised the ground under the next bridge.
  const twice = embankmentRelief(survey, 0, [{ ...strip, pts: [at(0, 0), at(0, 0.05), at(20, 0)], nap: [6, 6, 6] }]);
  near(twice(-9, 0), 0); near(twice(-3, 0), 0);
});

test('embankments.json: every planned strip is well-formed, gentle, and keeps Carrascoplein w437363914 clear', async () => {
  const { readFileSync } = await import('node:fs');
  const { toLocal } = await import('./groundStore.js');
  const strips = JSON.parse(readFileSync('src/canalRecall/ownGround/embankments.json', 'utf8')) as { id: string; pts: [number, number][]; nap: number[]; l: number; r: number; f?: [number, number] }[];
  assert.ok(strips.length > 10);
  for (const s of strips) {
    assert.equal(s.pts.length, s.nap.length, s.id);
    assert.ok(s.pts.slice(1).every((q, i) => Math.hypot(...toLocal(q[0], q[1]).map((v, k) => v - toLocal(s.pts[i][0], s.pts[i][1])[k]) as [number, number]) > 0.3), `${s.id} has two points on one spot`);
    assert.ok(s.l + s.r >= 3, `${s.id} ${s.l} ${s.r}`);
    const p = s.pts.map(q => toLocal(q[0], q[1]));
    for (let i = 1; i < p.length; i++) assert.ok(Math.abs(s.nap[i] - s.nap[i - 1]) <= 0.06 * Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) + 0.02, `${s.id} is steep`);
  }
  const carrasco = strips.find(s => s.id.startsWith('w353497752@'));
  assert.ok(!carrasco || (carrasco.f?.[0] ?? 0) >= 1, 'w353497752 strip must stay behind Carrascoplein footpath 437363914');
});

test('bankPasses: a bank stays open only where a street crosses the road on it (Ringweg-Noord 7376548, Lelylaan 7382981; #528)', async () => {
  const { bankPasses } = await import('./wayDecks.js');
  // 7376548: a path along the water clips the far bank at the deck's right edge (36.1).
  assert.deepEqual(bankPasses([[12.5, 45.4]], [[35, 52.4]], [26.8, 19.8, 31.9, 33.7, 36.1]), [[35, 45.4]]);
  // 7382981: Saskia van Uijlenburgkade crosses the south bank; the north bank is the carriageway coming down.
  assert.deepEqual(bankPasses([[15.5, 70.7]], [[6, 24.9], [54.2, 81.6]], [22, 27.2, 32.3]), [[15.5, 24.9]]);
  // Ringweg-Oost 1485097481: no street crosses on the far bank, but the street's floor let its ground down 4 m.
  assert.deepEqual(bankPasses([[14.9, 39]], [[6, 11], [36.5, 43.4]], [24.5]), []);
  assert.deepEqual(bankPasses([[14.9, 39]], [[6, 11], [36.5, 43.4]], [24.5], lo => lo > 30), [[36.5, 39]]);
});
