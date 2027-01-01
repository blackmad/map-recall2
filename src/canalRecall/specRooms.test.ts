// Lane 2d-f: rooms behind the storefront specs' glass (specRooms.ts). Example from the 2026-12-17 sweep: A-Fusion,
// `a-fushion-42477`, pand 0363100012242477 (4.87742, 52.39488).
//   node --import tsx --test src/canalRecall/specRooms.test.ts
import './storefrontRelief.testenv.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxMinusHoles, SPEC_GLASS_TINT, SPEC_DEAD_PANES, specGlassOnEdges, specGlassStamps, specRoomsOn, tintToward, type SpecGlassRect } from './specRooms.js';
import { compileStorefront } from './storefronts.js';
import { STOREFRONT_SPECS } from './storefrontSpecs.js';
import { STOREFRONT_WALLS } from './storefrontWalls.generated.js';
import { STOREFRONT_BY_SLUG, decorateFront } from './landmarkFrontData.js';
import { PAINTED_TEMPLATE } from './paintedShops.js';
import { buildFeatureChunk, meshBuildingFor, ORIGIN } from './threeBuildingFeatures.js';
import { fitSpec, specFitOn } from './storefrontSpecFit.js';
import { STOREFRONT_SPEC_FIT } from './storefrontSpecFit.generated.js';

const g = globalThis as Record<string, unknown>;
const withFlag = <T>(on: boolean, fn: () => T): T => {
  const was = g.__canalRecallSpecRooms;
  g.__canalRecallSpecRooms = on;
  try { return fn(); } finally { if (was === undefined) delete g.__canalRecallSpecRooms; else g.__canalRecallSpecRooms = was; }
};
const area = (rs: readonly SpecGlassRect[]) => rs.reduce((m, [a, b, c, d]) => m + (b - a) * (d - c), 0);
const SLUG = 'a-fushion-42477', PAND = 'NL.IMBAG.Pand.0363100012242477';
const FUSION = { type: 'Feature' as const, properties: { id: PAND, tier: 3, minHeight: 0, height: 28.7, facadeStyle: 'postwar', facade: 'postwar-priorBrickRed', sideColour: '#8c5b4d', groundColour: '#8c5b4d', groundFloorHeightM: 4.2, constructionYear: 2012 } as Record<string, unknown>,
  geometry: { type: 'Polygon', coordinates: [[[4.877589, 52.394761], [4.877421, 52.394883], [4.877332, 52.394836], [4.877239, 52.394788], [4.877405, 52.394669], [4.877533, 52.394576], [4.877629, 52.394507], [4.877673, 52.394531], [4.87781, 52.394602], [4.877589, 52.394761]]] } };

test('flag on by default; the global wins', () => {
  assert.equal(specRoomsOn(), process.env.SPEC_ROOMS !== '0');
  assert.equal(withFlag(false, specRoomsOn), false);
});

test('a slab less its holes keeps exactly the rest', () => {
  const holes: SpecGlassRect[] = [[1, 2, 0.5, 3], [3, 5, 0.5, 2.5]];
  const parts = boxMinusHoles(0, 6, 0, 4, holes);
  assert.ok(Math.abs(area(parts) - (24 - area(holes))) < 1e-9);
  for (const [a, b, c, d] of parts) for (const [ha, hb, hc, hd] of holes) assert.ok(b <= ha + 1e-9 || a >= hb - 1e-9 || d <= hc + 1e-9 || c >= hd - 1e-9, 'no piece covers a hole');
  assert.deepEqual(boxMinusHoles(0, 6, 0, 4, []), [[0, 6, 0, 4]]);
});

test('stamps land on the wall that carries them, in metres along it', () => {
  const o = { lng: 4.9, lat: 52.37 }, kx = 111_320 * Math.cos(o.lat * Math.PI / 180);
  // A 10 m wall due east from the origin; a pane from 2 to 4.5 m, 0.5 to 3 m up.
  const start: [number, number] = [4.9, 52.37], end: [number, number] = [4.9 + 10 / kx, 52.37];
  const [s] = specGlassStamps(start, end, [[2, 4.5, 0.5, 3]], o);
  const edges = [{ x0: 0, y0: 0.4, x1: 10, y1: 0.4, len: 10 }, { x0: 10, y0: 0.4, x1: 10, y1: 8, len: 7.6 }];
  const [p] = specGlassOnEdges([s], edges, o);
  assert.equal(p.e, edges[0]);
  assert.ok(Math.abs(p.a0 - 2) < 0.01 && Math.abs(p.a1 - 4.5) < 0.01, `${p.a0} ${p.a1}`);
  assert.deepEqual([p.z0, p.z1], [0.5, 3]);
  // No parallel wall within SPEC_WALL_M: no room.
  assert.equal(specGlassOnEdges([s], [{ x0: 0, y0: 3, x1: 10, y1: 3, len: 10 }], o).length, 0);
});

test('compile: rooms open the shop windows and cut the slab; without, the front is as before', () => {
  const spec = STOREFRONT_SPECS[SLUG]!, wall = STOREFRONT_WALLS[SLUG]!;
  const before = compileStorefront(SLUG, spec, wall), rooms = compileStorefront(SLUG, spec, wall, { rooms: true });
  assert.equal(before.roomGlass, undefined);
  assert.equal(rooms.roomGlass?.length, 2, 'W D W: two shop windows');
  const glassHex = '#3c4854';
  const glassBoxes = (f: typeof before) => f.boxes.filter(b => b.hex === glassHex);
  assert.ok(glassBoxes(rooms).length < glassBoxes(before).length, 'the shop windows lose their opaque glass');
  const slabArea = (f: typeof before) => f.boxes.filter(b => b.hex === spec.wall && (b.out0 ?? 0) === 0 && b.out1 === 0.06).reduce((m, b) => m + (b.x1 - b.x0) * (b.z1 - b.z0), 0);
  assert.ok(Math.abs(slabArea(before) - slabArea(rooms) - area(rooms.roomGlass!)) < 1e-6, 'the slab loses exactly the glass');
});

test('decorator and mesher: the pand carries its glass; walls draw glass panes and the cell-room tier rooms; off is as before', () => {
  assert.ok(STOREFRONT_BY_SLUG.get(SLUG)?.roomGlass?.length, 'compiled with the flag at load');
  const f = decorateFront(FUSION);
  const glass = f.properties.frontGlass as number[][];
  assert.equal(glass.length, 2); assert.equal(f.properties.frontCarrier, 'A-Fusion');
  const bare = { ...f, properties: { ...f.properties, frontGlass: undefined } };
  const on = withFlag(true, () => buildFeatureChunk([f], 'photo', 'walls'));
  const off = withFlag(false, () => buildFeatureChunk([f], 'photo', 'walls'));
  const none = withFlag(false, () => buildFeatureChunk([bare], 'photo', 'walls'));
  for (const k of ['positions', 'uvs', 'layers', 'tints', 'accents', 'indices'] as const) assert.deepEqual([...off[k]], [...none[k]], `off: as before (${k})`);
  assert.ok(on.ranges.some(r => r.id.startsWith(PAND) && r.id.includes('cellpane')), `glass panes: ${on.ranges.map(r => r.id).join(', ')}`);
  const rooms = withFlag(true, () => buildFeatureChunk([f], 'photo', 'cellRooms'));
  assert.ok(rooms.vertexCount > 100, `a room (${rooms.vertexCount} vertices)`);
  assert.equal(ORIGIN.lat, 52.37, 'the kit fronts and the stamps share the frame');
});

test('SPEC_DEAD_PANES is exactly the panes that land on no wall of their pand (building tiles)', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), { join } = await import('node:path'), { gunzipSync } = await import('node:zlib');
  const want = new Set(Object.values(STOREFRONT_WALLS).map(w => w.pand));
  const geo = new Map<string, { type: string; coordinates: number[][][] | number[][][][] }>(), dir = 'public/data/extracts/amsterdam/building-tiles/14';
  for (const x of readdirSync(dir)) for (const t of readdirSync(join(dir, x))) for (const ft of JSON.parse(gunzipSync(readFileSync(join(dir, x, t))).toString()).features ?? []) if (want.has(ft.properties.id) && !geo.has(ft.properties.id)) geo.set(ft.properties.id, ft.geometry);
  const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), dead: Record<string, 'all' | number[]> = {};
  for (const [slug, front] of STOREFRONT_BY_SLUG) {
    const spec = STOREFRONT_SPECS[slug], wall = STOREFRONT_WALLS[slug];
    // Compiled as the game does (spec fit included), every pane open for the ones with dead panes too.
    const fit = STOREFRONT_SPEC_FIT[slug];
    const glass = SPEC_DEAD_PANES[slug] && spec && wall ? compileStorefront(slug, specFitOn() && fit ? fitSpec(spec, fit) : spec, wall, { rooms: true }).roomGlass : front.roomGlass;
    if (!glass?.length) continue;
    const g0 = geo.get(front.ids[0]);
    if (!g0) { dead[slug] = 'all'; continue; }
    const ring = ((g0.type === 'Polygon' ? g0.coordinates[0] : (g0.coordinates as number[][][][])[0][0]) as number[][]).map(([a, b]) => [(a - ORIGIN.lng) * kx, (b - ORIGIN.lat) * 110_540]);
    const edges = ring.slice(0, -1).map((p, i) => ({ x0: p[0], y0: p[1], x1: ring[i + 1][0], y1: ring[i + 1][1], len: Math.hypot(ring[i + 1][0] - p[0], ring[i + 1][1] - p[1]) }));
    const st = specGlassStamps(front.start, front.end, glass, ORIGIN);
    const lands = new Set(specGlassOnEdges(st, edges, ORIGIN).map(o => o.k)), off = st.map((_, k) => k).filter(k => !lands.has(k));
    if (off.length) dead[slug] = off.length === st.length ? 'all' : off;
  }
  assert.deepEqual(dead, SPEC_DEAD_PANES);
  assert.equal(STOREFRONT_BY_SLUG.get('de-aardige-pers-58278')?.roomGlass?.length, 2, 'the shop windows open though the slivers beside the door cannot (eccff7f9)');
  const open = [...STOREFRONT_BY_SLUG.values()].filter(f => f.roomGlass?.length).length;
  assert.ok(open >= 250, `${open} specs open their glass`);
});

test("tint: toward the glass colour (pane) or its hue at the surface's brightness (room); nothing for no colour", () => {
  assert.equal(tintToward('#808080', '#5a4a38', 0, false), '#808080');
  assert.equal(tintToward('#808080', 'warm', 0.5, false), '#808080');
  assert.equal(tintToward('#000000', '#5a4a38', 1, false), '#5a4a38');
  const warm = tintToward('#808080', '#5a4a38', SPEC_GLASS_TINT.room, true), n = parseInt(warm.slice(1), 16);
  const [r, gg, b] = [n >> 16, (n >> 8) & 255, n & 255], luma = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
  assert.ok(r > gg && gg > b, `a warm shift (${warm})`);
  assert.ok(Math.abs(luma - 128) < 2, `at the surface's own brightness (${luma.toFixed(1)})`);
});

test("a spec's own glass colour: carried from the spec to its pand, tints its panes and rooms; geometry as without", () => {
  const withHex = [...STOREFRONT_BY_SLUG.values()].filter(f => f.roomGlass?.length && f.roomGlassHex);
  assert.ok(withHex.length >= 40, `specs whose open glass has its own colour (${withHex.length})`);
  for (const f of withHex) assert.match(f.roomGlassHex!, /^#[0-9a-f]{6}$/i);
  assert.equal(STOREFRONT_BY_SLUG.get(SLUG)?.roomGlassHex, undefined, 'A-Fusion states no glass colour');
  const f = decorateFront(FUSION);
  assert.equal(f.properties.frontGlassHex, undefined);
  const warm = { ...f, properties: { ...f.properties, frontGlassHex: '#5a4a38' } };
  for (const mode of ['walls', 'cellRooms'] as const) {
    const plain = withFlag(true, () => buildFeatureChunk([f], 'photo', mode)), tinted = withFlag(true, () => buildFeatureChunk([warm], 'photo', mode));
    assert.deepEqual([...tinted.positions], [...plain.positions], `${mode}: same geometry`);
    assert.notDeepEqual([...tinted.tints], [...plain.tints], `${mode}: the colour differs`);
  }
});

test('beside another business the spec window is open over its whole pane, with its own kind of room (De Aardige Pers)', () => {
  // Its ground floor carries painted shop cells beside the bakery's front; the cell under the window opened instead of the window,
  // so half the window looked at brick, and the room held the bakery's bread.
  const id = 'NL.IMBAG.Pand.0363100012158278', wall = [[4.874416, 52.374178], [4.874265, 52.374214]];
  const feature = decorateFront({ type: 'Feature', properties: { id, tier: 3, minHeight: 0, height: 14.12, groundFloorHeightM: 3.2, sideColour: '#8c5b4d', groundColour: '#8c5b4d', facade: 'c19-priorBrickRed', facadeStyle: 'c19',
    shopKind: 'shopCafe', shopColour: '#d6c7a1', shopBesideSpec: 1, shopTemplate: ['bakery', 4.874401, 52.374182, 'SALVO'], shopUnits: [['bakery', 4.874416, 52.374178, 4.8743548, 52.3741926, 'SALVO']] },
  geometry: { type: 'Polygon', coordinates: [[...wall, [4.874195, 52.374106], [4.874347, 52.374071], wall[0]]] } } as never) as never;
  const building = meshBuildingFor(feature, 'photo');
  assert.equal(building?.specGlass?.template, PAINTED_TEMPLATE.shopCafe);
  assert.equal(building?.specGlass?.rects.length, 2);
  g.__canalRecallShop3dInteriors = true;
  try {
    const { positions: P, indices: I } = withFlag(true, () => buildFeatureChunk([feature], 'photo'));
    const kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180), at = ([lng, lat]: number[]) => [(lng - ORIGIN.lng) * kx, (lat - ORIGIN.lat) * 110540];
    const [s, e] = wall.map(at), len = Math.hypot(e[0] - s[0], e[1] - s[1]), u = [(e[0] - s[0]) / len, (e[1] - s[1]) / len], n = [u[1], -u[0]];
    // Solid wall standing in the wall's own plane at `x` metres along it, 1.75 m up.
    const wallAt = (x: number): boolean => {
      for (let q = 0; q < I.length; q += 3) {
        const [a, b, c] = [0, 1, 2].map(k => { const v = I[q + k] * 3, dx = P[v] - s[0], dy = P[v + 1] - s[1]; return [dx * u[0] + dy * u[1], P[v + 2], dx * n[0] + dy * n[1]]; });
        const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        if (Math.abs(d) < 1e-6 || Math.max(Math.abs(a[2]), Math.abs(b[2]), Math.abs(c[2])) > 0.008) continue;
        const i = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (1.75 - a[1])) / d, j = ((b[0] - a[0]) * (1.75 - a[1]) - (x - a[0]) * (b[1] - a[1])) / d;
        if (i >= 0 && j >= 0 && i + j <= 1) return true;
      }
      return false;
    };
    for (const x of [4.85, 5.2, 5.6, 6.3, 7, 7.6]) assert.equal(wallAt(x), false, `open at ${x} m`);
    for (const x of [9, 10]) assert.equal(wallAt(x), true, `wall at ${x} m`);
  } finally { delete g.__canalRecallShop3dInteriors; }
});
