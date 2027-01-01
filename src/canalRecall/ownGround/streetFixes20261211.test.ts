// Lane street-fixes-20261211: the named regressions of the 2026-12-11 street notes that have a pure rule.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KLINKER_TONES, klinkerJitter, klinkerToneFlag, klinkerTones } from './streetTextures.js';
import { GROUND_TRIALS, TRIAL_DEFAULTS_ON, groundTrialFlags, groundTrialOptions, trialOn } from './groundFixes.js';
import { BELT_RING_LNGLAT, insideBelt } from './bridgeBelt.js';
import { measuredKind, registerHint } from './bridgeKit.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GroundField } from './heightField.js';
import { GroundSurface, type DeckSurface } from './surface.js';
import type { DeckProfile } from '../elevation/bridgeDeck.js';
import { GroundStore } from './groundStore.js';
import { RoadIndex } from './roadSurfaces.js';
import { CLIFF_PAIRS_MIN, deckCliffs, surveyDrape } from './deckCliffs.js';

const KX = 111320 * Math.cos(52.37 * Math.PI / 180), KY = 110540;
const at = (lng: number, lat: number): [number, number] => [(lng - 4.9) * KX, (lat - 52.37) * KY];

test('3802ecd9 Brederodestraat: muted klinkers keep the mean, lose the hue casts, and mixed is unchanged', () => {
  assert.equal(klinkerTones('mixed'), KLINKER_TONES);
  assert.equal(klinkerJitter('mixed'), 14);
  const muted = klinkerTones('muted');
  assert.equal(muted.length, KLINKER_TONES.length);
  for (let c = 0; c < 3; c++) {
    const mean = muted.reduce((a, t) => a + t[c], 0) / muted.length;
    assert.ok(Math.abs(mean - 1) < 0.02, `channel ${c} mean ${mean}`);
  }
  // No brick's channels more than 2 % apart (the mixed blue-green brick was 14 %), and the spread is under half.
  for (const t of muted) assert.ok(Math.max(...t) - Math.min(...t) <= 0.02, `${t}`);
  const spread = (ts: readonly (readonly number[])[]) => Math.max(...ts.map(t => t[1])) - Math.min(...ts.map(t => t[1]));
  assert.ok(spread(muted) < spread(KLINKER_TONES) / 2);
  // Default muted (integrator 2026-12-11); ?klinkerTone=mixed or =0 draws the old mix.
  assert.equal(klinkerToneFlag(''), 'muted');
  assert.equal(klinkerToneFlag('?klinkerTone=muted'), 'muted');
  assert.equal(klinkerToneFlag('?klinkerTone=mixed'), 'mixed');
  assert.equal(klinkerToneFlag('?klinkerTone=0'), 'mixed');
});

test('street trials: benchClear, beltArches, kerbEnds, kerbGutter, drapeSeal, zonePlateaus, railLight, classicSpan, deckBisect, laneStrips, stopIslands and streetDips default on (=0 turns each off), surveySurface opt-in; options carry only what moved', () => {
  assert.deepEqual([...TRIAL_DEFAULTS_ON].sort(), ['beltArches', 'benchClear', 'classicSpan', 'deckBisect', 'drapeSeal', 'kerbEnds', 'kerbGutter', 'laneStrips', 'railLight', 'stopIslands', 'streetDips', 'zonePlateaus']);
  assert.equal(trialOn(undefined, 'deckBisect'), true);
  assert.equal(trialOn({ deckBisect: false }, 'deckBisect'), false);
  assert.deepEqual(groundTrialFlags('?deckBisect=0&railLight=0&classicSpan=0'), { deckBisect: false, railLight: false, classicSpan: false });
  assert.deepEqual(groundTrialFlags(''), {});
  assert.deepEqual(groundTrialOptions(groundTrialFlags('')), {});
  for (const t of GROUND_TRIALS) {
    const def = TRIAL_DEFAULTS_ON.has(t);
    assert.equal(trialOn(undefined, t), def, `${t} default`);
    // Asking for the default changes nothing; asking for the other state is carried to the cell.
    assert.deepEqual(groundTrialFlags(`?x=1&${t}=${def ? 1 : 0}`), {});
    assert.deepEqual(groundTrialFlags(`?x=1&${t}=${def ? 0 : 1}`), { [t]: !def });
    assert.deepEqual(groundTrialOptions(groundTrialFlags(`?${t}=${def ? 'off' : 'on'}`)), { trials: { [t]: !def } });
    assert.equal(trialOn(groundTrialOptions(groundTrialFlags(`?${t}=${def ? 0 : 1}`)).trials, t), !def);
  }
});

test('fd835ca9 Hennetjesbrug (BRU0179): outside the belt a classic humped steel deck is a girder; inside it stays an arch', () => {
  assert.ok(BELT_RING_LNGLAT.length > 10);
  // The Hennetjesbrug, Nicolaas Beetsstraat over the Jacob van Lennepkanaal.
  assert.equal(insideBelt(...at(4.866720, 52.363774)), false);
  // Belt bridges: the Leidsegracht at the Prinsengracht, the Singelgracht at the Leidseplein, the Blauwbrug, the Magere Brug.
  for (const [lng, lat] of [[4.8840, 52.3660], [4.8812, 52.3627], [4.9010, 52.3667], [4.9025, 52.3633]] as const) assert.ok(insideBelt(...at(lng, lat)), `${lng},${lat}`);
  // Outside: De Pijp (Ceintuurbaan over the Boerenwetering), Oost (Linnaeusstraat), Kinkerbuurt (Bilderdijkkade).
  for (const [lng, lat] of [[4.8890, 52.3530], [4.9265, 52.3590], [4.8680, 52.3700]] as const) assert.ok(!insideBelt(...at(lng, lat)), `${lng},${lat}`);
  const hint = registerHint('BRU0179');
  assert.equal(hint?.material, 'steel'); assert.equal(hint?.classic, true);
  assert.equal(measuredKind('steel-deck', 14, 0.6, 12, hint), 'arch');
  assert.equal(measuredKind('steel-deck', 14, 0.6, 12, hint, null, true), 'arch');
  assert.equal(measuredKind('steel-deck', 14, 0.6, 12, hint, null, false), 'girder');
  // Masonry stays an arch wherever it is.
  assert.equal(measuredKind('masonry-arch', 14, 0.6, 12, { material: 'masonry', classic: true, light: false, movable: false }, null, false), 'arch');
});

test('92c11038 / 82a2c4e9 kerb gutter: the shade is on the kerb\'s own face, nothing lies on the road, off: identical', async () => {
  const { buildRoadSurfaces, kerbEdges, RoadIndex, KERB_GUTTER, KERB_TOP, KERB_FACE_BOTTOM, kerbShadowTint, kerbShadowEnds } = await import('./roadSurfaces.js');
  const { encodeLine } = await import('./parks.js');
  // A carriageway (y < 0) against a footway (y > 0): one kerb along y = 0, the low side below it.
  const polys = [{ c: 'carriage' as const, k: 'asphalt' as const, ring: [[0, -8], [40, -8], [40, 0], [0, 0]] as [number, number][] }, { c: 'foot' as const, k: 'paving' as const, ring: [[0, 0], [40, 0], [40, 4], [0, 4]] as [number, number][] }];
  const kerbs = kerbEdges(polys.map(p => ({ c: p.c, h: 0, rings: [p.ring] })));
  const cell = { version: 1, key: '0_0', surfaces: polys.map(p => ({ k: p.k, c: p.c, h: 0, r: [encodeLine(p.ring)] })), kerbs: kerbs.map(encodeLine), coverWays: [] } as never;
  const input = { height: () => 0, deckHeight: () => 0, deckWeight: () => 0, overWater: () => false, lod: 0 as const };
  const before = buildRoadSurfaces(cell, new RoadIndex([cell]), input).layers.kerb!;
  const again = buildRoadSurfaces(cell, new RoadIndex([cell]), { ...input, kerbGutter: false }).layers.kerb!;
  assert.deepEqual(again.positions, before.positions);
  const after = buildRoadSurfaces(cell, new RoadIndex([cell]), { ...input, kerbGutter: true }).layers.kerb!;
  const tint = kerbShadowTint(), end = kerbShadowEnds().asphalt!;
  // Darkening of a vertex as a share of the face's (0: the asphalt's own tone, 1: the groove tint).
  const darkening = (c: ArrayLike<number>, i: number) => Math.max(...[0, 1, 2].map(k => (end[k] - c[i + k]) / (end[k] - tint[k])));
  const far = (m: typeof before) => { let r = 0; for (let i = 0; i < m.positions.length; i += 3) if (m.positions[i + 1] < 0) r = Math.max(r, -m.positions[i + 1]); return r; };
  // Nothing lies on the road: a strip there hung over it or was hidden by it (Saltetstraat, 2026-12-25).
  for (let i = 0; i < after.positions.length; i += 3) assert.ok(after.positions[i + 1] > -1e-6, `kerb vertex over the road at ${after.positions[i + 1]}`);
  // The face darkens from its top down, to KERB_GUTTER.shade where the street lies.
  const { LIFT } = await import('./streets.js');
  for (let i = 0; i < after.positions.length; i += 3) if (Math.abs(after.positions[i + 2] - KERB_FACE_BOTTOM) < 1e-6) {
    const atStreet = 1 + (after.colors![i] - 1) * (KERB_TOP - LIFT.carriageway) / (KERB_TOP - KERB_FACE_BOTTOM);
    assert.ok(Math.abs(atStreet - KERB_GUTTER.shade) < 0.01, `${atStreet}`);
  }
  let core = 0; for (let i = 0; i < before.positions.length; i += 3) if (before.positions[i + 1] < 1e-6) core = Math.max(core, darkening(before.colors!, i));
  assert.ok(far(after) <= far(before) + 1e-6, `${far(after)} vs ${far(before)}`);
  assert.ok(core > 0.99, 'the face end stays the groove tint');
});

test('1c053e46 / 3802ecd9 kerb ends: a run bending from klinker onto a red fietspad ends red only beside the red', async () => {
  const { kerbEndPieces } = await import('./roadSurfaces.js');
  const K: [number, number, number] = [0.6, 0.5, 0.45], R: [number, number, number] = [0.9, 0.5, 0.45];
  // A kerb along y = 0 from x = 0 to 20, the low side at y < 0 (into = +1: the upper side is way-left).
  const line: [number, number][] = [[0, 0], [5, 0], [10, 0], [15, 0], [20, 0]];
  const pieces = kerbEndPieces(line, 1, R, 'carriage', x => (x > 12 ? R : x < 8 ? K : null));
  assert.deepEqual(pieces.map(p => [p.pts.map(q => q[0]), p.end]), [[[0, 5, 10, 15], K], [[15, 20], R]]);
  // One tone along the whole run: one piece, the run as it was.
  assert.deepEqual(kerbEndPieces(line, 1, R, 'carriage', () => K), [{ pts: line, end: K }]);
  // No probe finds a low surface: the run's own tone.
  assert.deepEqual(kerbEndPieces(line, 1, R, 'carriage', () => null), [{ pts: line, end: R }]);
});

test('9a4d3e2c pinned on the published parks-v1 cell -3_-1: with benchClear no bench stands within 0.45 m of a wall, fence or hedge line', async () => {
  const { readFileSync } = await import('node:fs');
  const { gunzipSync } = await import('node:zlib');
  const { buildParks, decodeLine } = await import('./parks.js');
  const { clearBenches, BENCH_CLEAR_M } = await import('./benchClearance.js');
  const cell = JSON.parse(gunzipSync(readFileSync('public/data/extracts/amsterdam/parks-v1/cells/-3_-1.json.gz')).toString());
  const lines = cell.lines.map((l: { g: number[] }) => decodeLine(l.g));
  const dist = (line: readonly [number, number][], x: number, y: number) => {
    let best = Infinity;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
      best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    }
    return best;
  };
  // The planter (centre local -2196.5, -804.5, by the note's view centre 52.36277 N 4.86783 E): benches on its wall ring.
  const benches = cell.points.filter((p: { k: string }) => p.k === 'bench').map((p: { p: [number, number]; a?: number }) => ({ p: [p.p[0] / 10, p.p[1] / 10] as [number, number], a: p.a ?? 0 }));
  const near = benches.filter((b: { p: [number, number] }) => Math.hypot(b.p[0] + 2196.5, b.p[1] + 804.5) < 6);
  assert.ok(near.filter((b: { p: [number, number] }) => lines.some((l: [number, number][]) => dist(l, b.p[0], b.p[1]) < 0.05)).length >= 8, 'the pin still sees benches on the planter wall');
  const cleared = clearBenches(benches, lines.map((l: [number, number][]) => ({ pts: l, closed: l.length > 3 && l[0][0] === l[l.length - 1][0] && l[0][1] === l[l.length - 1][1] })));
  for (const b of cleared) for (const l of lines) assert.ok(dist(l, b.p[0], b.p[1]) >= BENCH_CLEAR_M - 0.05, `bench at ${b.p} ${dist(l, b.p[0], b.p[1]).toFixed(2)} m from a line`);
  // The drawn cell: the trial changes the furniture only, and the planter's duplicate wall ring is drawn once.
  const off = buildParks(cell, () => 0, 0), on = buildParks(cell, () => 0, 0, () => false, false, undefined, { benchClear: true });
  assert.deepEqual(Object.keys(on.layers).sort(), Object.keys(off.layers).sort());
  for (const k of Object.keys(off.layers) as (keyof typeof off.layers)[]) if (k !== 'furniture') assert.deepEqual(on.layers[k]!.positions, off.layers[k]!.positions, k);
  assert.ok(on.stats.wallM < off.stats.wallM, `wall metres ${on.stats.wallM} vs ${off.stats.wallM}`);
  assert.equal(on.stats.benches, off.stats.benches);
});

// ------------------------------------------------- 0052abb2: the Ryckerbrug (BRU0167), stations across a bent deck
/** A deck bending 8° left at its middle station, 20 m of riding width on the left (the bend's inside), on flat relief. */
function bentDeck(): DeckProfile {
  const n = 121, x = new Float64Array(n), y = new Float64Array(n), s = new Float64Array(n), h = new Float64Array(n), hw = new Float64Array(n), left = new Float64Array(n), right = new Float64Array(n);
  const turn = 8 * Math.PI / 180;
  for (let i = 0; i < n; i++) {
    s[i] = i * 0.5;
    const a = i <= 60 ? 0 : turn, d = i <= 60 ? s[i] : s[i] - 30;
    x[i] = i <= 60 ? d : 30 + d * Math.cos(a); y[i] = i <= 60 ? 0 : d * Math.sin(a);
    // A deck rising 1 m over its span: the level a station reads differs a metre end to end.
    h[i] = s[i] < 10 || s[i] > 50 ? 0 : (s[i] - 10) / 40;
    hw[i] = 4; left[i] = 20; right[i] = 4;
  }
  return { id: 'BENT', name: 'bent', family: 'steel-deck', x, y, s, h, halfWidth: hw, water: [10, 50], deck: [10, 50], bbox: [-5, -10, 65, 30], edges: { left, right } };
}
function bentSurface(bisect: boolean): { surface: GroundSurface; deck: DeckSurface } {
  const field = new GroundField(2, 100);
  for (const [tx, ty] of [[-1, -1], [0, -1], [-1, 0], [0, 0]] as const) field.addTile(tx, ty, new Float32Array(50 * 50).fill(1));
  const surface = new GroundSurface(field, { cx: 0, cy: 0, r: 1, a: [0, 1, 0, 0, 0, 0], b: [0, 0, 1, 0, 0, 0] }, 1);
  if (bisect) surface.bisectStations = true;
  return { surface, deck: surface.addDeck(bentDeck()) };
}

test('0052abb2 deckBisect: across the inside of a bend, 18 m off the road line, the riding surface has no cliff', () => {
  const steps = (bisect: boolean) => {
    const { surface } = bentSurface(bisect);
    // A line parallel to the first leg, 18 m to its left, through the bend's bisector at x = 30 + 18·tan(4°).
    let worst = 0;
    for (let x = 20; x < 40; x += 0.25) worst = Math.max(worst, Math.abs(surface.height(x + 0.25, 18) - surface.height(x, 18)));
    return worst;
  };
  const before = steps(false), after = steps(true);
  // Nearest-segment stations jump 2·18·tan(4°) = 2.5 m at the bisector: 6 cm of deck level in 0.25 m. Bisector stations
  // step no more than the deck's own grade allows (0.25 m × 1/40 plus the lattice's lean).
  assert.ok(before > 0.05, `before ${before}`);
  assert.ok(after < 0.02, `after ${after}`);
  // On by default since 12-12; off (`?deckBisect=0`) the deck is unmarked: the old stations, exactly.
  assert.equal(trialOn(undefined, 'deckBisect'), true);
  assert.equal(bentSurface(false).deck.bisect, undefined);
  // On the road line itself the two agree (the bisector stations are the nearest-segment ones there).
  const a = bentSurface(false), b = bentSurface(true);
  for (const x of [5, 15, 29.5, 45, 58]) {
    const y = x <= 30 ? 0 : (x - 30) * Math.tan(8 * Math.PI / 180);
    const p = GroundSurface.locate(a.deck, x, y), q = GroundSurface.locate(b.deck, x, y);
    assert.ok(Math.abs(p.s - q.s) < 0.05, `station at x=${x}: ${p.s} vs ${q.s}`);
  }
});

test('0052abb2 pinned on the published extract: the Ryckerbrug (BRU0167) riding surface has cliffs without deckBisect and none with it', async () => {
  const ROOT = 'public/data/extracts/amsterdam';
  const read = async (path: string) => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const cliffs = async (trials: { deckBisect: boolean }) => {
    const store = new GroundStore(read, { roads: true, trials, ...(trials.deckBisect ? {} : { approachRamps: false }) }); // the cliffs stood on the short ramps of before 2026-12-22
    await store.init();
    await store.prepareCell('-2_0');
    const deck = store.surface.decks.find(d => d.profile.id === 'BRU0167');
    assert.ok(deck, 'BRU0167 placed in cell -2_0');
    const [x0, y0, x1, y1] = deck.profile.bbox;
    const keys = [...store.roadCells].filter(k => { const r = store.cellRect(k); return r[2] >= x0 - 5 && r[0] <= x1 + 5 && r[3] >= y0 - 5 && r[1] <= y1 + 5; });
    const index = new RoadIndex(await Promise.all(keys.map(k => store.roadCell(k))));
    return deckCliffs(deck, surveyDrape(store.surface, index, [x0, y0, x1, y1]), (x, y) => store.waterZ(x, y));
  };
  const before = await cliffs({ deckBisect: false }), after = await cliffs({ deckBisect: true });
  // 25 pairs, worst 0.58 m at 4.87433,52.371944 (the footway along the Lijnbaansgracht, 19 m off the Rozengracht's line).
  assert.ok(before.pairs >= CLIFF_PAIRS_MIN && before.worst > 0.4, `before ${before.pairs} pairs, worst ${before.worst}`);
  assert.equal(after.pairs, 0, `after ${after.pairs} pairs, worst ${after.worst}`);
});
