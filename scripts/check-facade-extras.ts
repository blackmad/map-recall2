// Facade extras: every component builds finite, unit-normal, in-frame geometry on a typical wall of
// each of its styles; door items need a door; choices are deterministic; the triangle budgets hold;
// ornaments are all-or-nothing; generic components turn up in a sample city and explicit assemblies
// require their recipe; extras only exist in the near chunk.
import { DOOR_FOOT } from '../src/canalRecall/doorFoot.js';
import type { PostwarFront } from '../src/canalRecall/postwarKit/fronts.js';
import assert from 'node:assert/strict';
import { ExtraSink, EXTRA_BUDGET, ORNAMENT_COMPONENTS, ROOF_COMPONENTS, WALL_COMPONENTS, COMPONENT_COUNT, chanceFor, wallExtras, extraUsage, type ExtraContext } from '../src/canalRecall/facadeExtras.ts';
import { buildFeatureChunk, ORIGIN } from '../src/canalRecall/threeBuildingFeatures.ts';
import { bayLookOpenings, proceduralOpenings, recipeBayOpenings } from '../src/canalRecall/facadeOpenings.ts';
import { doorSpan, windowSpans } from '../src/canalRecall/facadeOrnaments.ts';
import { buildChunk, type MeshBuilding } from '../src/canalRecall/threeBuildingMesh.ts';
import type { FacadeStyle } from '../src/canalRecall/genericFacades.ts';
import { resetStructurePriorFlag } from '../src/canalRecall/houseSpec/structurePrior.ts';
import { resetWallPaletteFlag } from '../src/canalRecall/look/wallFamilies.ts';
import { BAY_ENTRIES, bayVariant, paintedLayers } from '../src/canalRecall/bayLook.ts';
import { bayVariantOpenings } from '../src/canalRecall/facadeOpenings.ts';
import { noHouseFlagDiceOn } from '../src/canalRecall/shopProps/flags.ts';
import { ERA_SHAPE, SHUTTERED_OCCUPANCY } from '../src/canalRecall/look/eraWindows.ts';
import { extrasGridOn } from '../src/canalRecall/shopFixFlags.ts';
import { garageFitOn } from '../src/canalRecall/feedbackLateFlags.ts';

const STYLES: FacadeStyle[] = ['canal', 'c19', 'school', 'postwar', 'modern', 'tower'];
const wall = (style: ExtraContext['style'], id = 'h1', over: Partial<ExtraContext> = {}): ExtraContext => ({
  id, style, wallKey: '0,0', f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 10 }, base: 0, top: 14,
  layout: { bays: 2, bayWidthM: 5, groundM: 3.3, storeys: 3, storeyM: 3.1, doorBays: [0] }, wallHex: '#a4523b', accentHex: '#ffffff', groundLevel: true, ...over,
});
// Same explicit recipe as historicBalconies.test.ts. Zero generic probability is intentional:
// this capability fixture does not admit a neighborhood transfer or change runtime selection.
const EXPLICIT_COMPONENTS: Partial<Record<string, NonNullable<ExtraContext['recipe']>>> = {
  'historic-balcony-stack': { family: 'masonry', period: 'c19', confidence: .8, facadeAssembly: 'stacked-iron-balcony', sash: 'paired-transom', frameHex: '#ece7db', trimDensity: 'restrained' },
};
// Components the dice never pick (p 0): drawn only when a register or a spec forces them (registerForce; houseSpec/routeAFields.ts), still built and checked here.
// row-cornice, row-heads: house rows (lane R), drawn only when a row series states them (rowDress); never rolled.
const FORCED_ONLY = new Set(['postwar-read-front', 'read-bay', 'vertical-fins', 'rusticated-plinth', 'scaffolding', 'climbing-ivy', 'eared-surrounds', 'speklagen', 'row-cornice', 'row-heads', 'row-rustication', 'row-balcony', 'row-porch', 'row-stoop', 'row-glazing', 'row-shopfront', 'row-erker', 'row-floors', 'row-ground-wall', 'row-basement', 'row-sash', 'row-doorcase',
  // A converted pakhuis' loading-door bays (Prinseneiland, #516): stated by a row's design, never rolled.
  'row-warehouse-bay',
  // Generated housing of 1945-1984 (2026-12-22): the block's own draw in postwarKit/fronts.ts, never generic probability.
  'postwar-balcony-stacks', 'postwar-floor-bands', 'postwar-window-panels', 'postwar-closed-ground',
  // Post-war colour kit (2026-11-20): placed only by a pand's read in postwarKit/kit.ts, never by generic probability.
  'postwar-balcony-band', 'postwar-round-balconies', 'postwar-projecting-balconies', 'postwar-arcade', 'postwar-dark-erkers',
  'postwar-white-erkers', 'postwar-brick-erkers', 'postwar-stair-glazing',
  // Lane faces-20261217: note d3d4d950 (loading doors over windows); a register, a series or the belt look's pakhuis
  // states them (facadeNoDiceLines.test.ts). satellite-dishes was retired outright on main the same day.
  'warehouse-shutters',
  // Note dbb22e75 (2026-12-18): facade-garden cuboids by front doors read as placeholder bins (facadeNoDiceLines.test.ts).
  'geveltuin']);
// Feedback fixes that took a dice part off the dice (default on since 12-11; each flag =0 rolls it again). The checks
// below then pin them as forced-only: chance 0 on every style, never in the 3000-wall sample, still built and in frame.
// extrasGrid (shopFixFlags.ts, notes 2d036e59, fc012d2b): the basement light well and the window grilles stand only
// where a register states them (facadeExtrasGrid.test.ts pins where). garageFit (feedbackLateFlags.ts, note 08920521):
// no rolled post-war garage door; a stated one draws through the house line.
if (extrasGridOn()) { FORCED_ONLY.add('basement-well'); FORCED_ONLY.add('window-grilles'); }
if (garageFitOn()) FORCED_ONLY.add('garage-door');
// A row series' stated dressing (houseLine/rowFront.ts RowSeriesDraw via the mesher's rowDress): the three head kinds
// across the wall in thirds under a heavy cornice, so row-heads and row-cornice build every branch.
const rowDressFor = (c: ExtraContext): ExtraContext => {
  const L = c.f.len;
  return { ...c, streetSide: true, seriesId: 'check:row', rowDress: { cornice: 'heavy', heads: [
    { x0: 0, x1: L / 3, shape: 'flat', dressing: 'block-course' },
    { x0: L / 3, x1: 2 * L / 3, shape: 'flat', dressing: 'keystone' },
    { x0: 2 * L / 3, x1: L, shape: 'segmental', dressing: 'segmental-tympanum' },
    { x0: 0, x1: L / 2, shape: 'flat', dressing: 'jack-blocks', storeys: [2] },
    { x0: L / 2, x1: L, shape: 'round', dressing: 'arch-ring', storeys: [2] },
  ], warehouseBays: [{ x0: L * 0.3, x1: L * 0.7, shutterHex: '#2f4a3a', quoins: true, hoist: true, sideBays: 1 }], stoop: { end: 'start' }, balcony: { storeys: [1], axis: 'centre' }, erker: { storeys: [2], kind: 'canted', roofBalcony: true, side: 'right' }, floorsM: [3.4, 6.4], groundWalls: [{ x0: 0, x1: L, hex: '#e8e4da', top: 'scrolled' }], basements: [{ x0: 0, x1: L, hex: '#5a5a58', head: 'segmental', doors: [[0.5, 1.4]] }], glazing: { kind: 'sash', frameM: 0.08, barM: 0.03, panes: 8 }, doorcase: { material: 'stone', top: 'entablature', fanlight: true }, windowShare: 0.75, shopFront: { frameHex: '#2c2824', doorEnd: 'start' } } } as ExtraContext;
};
const STATED_FRONT: Readonly<Record<string, PostwarFront>> = {
  // A front as a photo shows it (postwarKit/readStreet.ts): stair glass over the door, a balcony either side, a garage.
  'postwar-read-front': { read: {
    openings: [{ a0: 7, a1: 8, sillM: 0, headM: 2.2, door: true }], stairs: [{ a0: 7, a1: 8, footM: 3, headM: 8 }], garages: [{ a0: 11, a1: 13.5, headM: 2.1, hex: '#384e5f' }],
    balconies: [{ a0: 1, a1: 4, deckM: 3.2, front: 'bars', hex: '#4c8f5c', door: { a0: 2, a1: 3, headM: 5.3 } }, { a0: 11, a1: 14, deckM: 3.2, front: 'panel', framed: true, hex: '#e4e2da' }],
  } },
  'postwar-balcony-stacks': { balcony: 'framed', front: 'panel', frontHex: '#e4e2da' }, 'postwar-floor-bands': { bands: true }, 'postwar-window-panels': { panelHex: '#c3c8c8' }, 'postwar-closed-ground': { ground: 'garages', groundHex: '#2f5f93' } };
const componentWall = (id: string, style: FacadeStyle): ExtraContext => {
  const recipe = EXPLICIT_COMPONENTS[id];
  // Shutters need the shuttered design's piers (look/eraWindows.ts): the fixture is a house that draws it.
  const house = id === 'shutters-3d' ? Array.from({ length: 256 }, (_, i) => `h${i}`).find(h => Math.abs(bayLookOpenings(h, 'canal').upper.width - SHUTTERED_OCCUPANCY / 2) < 1e-9)! : 'h1';
  const c = wall(style, house, recipe ? { recipe, openings: recipeBayOpenings('h1', recipe), streetSide: true } : {});
  // Post-war colour kit components draw only with a pand's read (postwarKit/kit.ts); give them a measured-looking one.
  if (id.startsWith('postwar-') && !STATED_FRONT[id]) return { ...c, streetSide: true, postwarKit: { balconyHex: '#3f4244', pierHex: '#d9d4c8', ...(id === 'postwar-stair-glazing' ? { stair: 'glazed-strip' as const } : {}), ...(id === 'postwar-white-erkers' ? { erker: 'white-glass' as const } : {}), ...(id === 'postwar-brick-erkers' ? { erker: 'brick' as const } : {}) } };
  // Generated housing's own fronts (postwarKit/fronts.ts) draw only what the block's draw states.
  if (STATED_FRONT[id]) return { ...c, streetSide: true, f: { ...c.f, len: 15 }, layout: { ...c.layout, bays: 5, bayWidthM: 3 }, postwarFront: STATED_FRONT[id] };
  // Corner pieces stand only at a street corner (cornerFit, lane feedback-late-20261211): the fixture wall ends on one.
  if (id === 'corner-sculpture' || id === 'school-tower') return { ...c, streetCornerEnds: { start: false, end: true } };
  // A read bay stands only where a photograph of the row shows one (houseLine/readFronts.ts).
  if (id === 'read-bay') return { ...c, streetSide: true, readBay: true };
  return id.startsWith('row-') ? rowDressFor(c) : c;
};
const finite = (s: ExtraSink, what: string) => {
  for (const t of s.tris) { assert.ok(t.p.flat().every(Number.isFinite), `${what}: finite`); assert.ok(Math.abs(Math.hypot(...t.n) - 1) < 1e-6, `${what}: unit normal`); }
};
assert.ok(COMPONENT_COUNT >= 70, `component count ${COMPONENT_COUNT}`);
assert.equal(new Set([...WALL_COMPONENTS, ...ROOF_COMPONENTS].map(c => c.id)).size, COMPONENT_COUNT, 'unique ids');

// Openings follow the painters (bayTextures.ts / facadeCells.ts).
const two = Array.from({ length: 64 }, (_, i) => `b${i}`).map(id => bayLookOpenings(id, 'canal')).find(o => o.upper.axes.length === 2)!;
assert.deepEqual(two.upper.axes, [0.25, 0.75], 'two bay-look canal windows on the quarter axes');
// The measured canal window (look/eraWindows.ts): its share of the storey, on the painter's centre line at 154 of 310 px.
assert.ok(Math.abs((two.upper.sill + two.upper.head) / 2 - 154 / 310) < 1e-9 && Math.abs(two.upper.head - two.upper.sill - ERA_SHAPE.canal.height) < 1e-9, 'bay-look window takes the measured share of the storey');
assert.ok(Math.abs(two.upper.width - ERA_SHAPE.canal.occupancy / 2) < 1e-9, 'bay-look window takes the measured share of its axis');
assert.ok(new Set(Array.from({ length: 64 }, (_, i) => bayLookOpenings(`b${i}`, 'canal').upper.axes.length)).size >= 2, 'bay-look window count varies by house');
assert.deepEqual(proceduralOpenings('c19').upper.axes, [0.5], 'one tall c19 window per bay');
assert.ok(proceduralOpenings('school').ribbon, 'procedural School windows are ribbons');

// Every wall component, on every style it claims.
const DOOR_ITEMS = ['stoop', 'double-stoop', 'gable-stone', 'door-pediment', 'door-canopy', 'door-lantern', 'entrance-slab', 'door-surround', 'brick-door-arch', 'portiek'];
// A c19 bay paints its door on the left; a procedural c19 cell paints it centrally.
// Extras must follow the current painter, rather than drawing a second central entrance.
{
  const kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
  const ll = (x: number, y: number) => [ORIGIN.lng + x / kx, ORIGIN.lat + y / 110540];
  // The expected axes are the 2-bay painter's; PR1's column prior (default on since round 126) gives this
  // 7 m fixture 3 columns, so the regression pins the prior off for this block.
  // The expected axis is also the brick c19 door cell's. Wall palette v4 (look/wallFamilies.ts) draws this fixture a
  // painted family, which takes the painted c19 preset's smooth door cell, a different but equally consistent door
  // (checked below); so the brick regression pins the v3 palette, as it pins the prior.
  const priorEnv = process.env.STRUCTURE_PRIOR, fit = globalThis as { __canalRecallWallFit?: boolean };
  process.env.STRUCTURE_PRIOR = '0'; resetStructurePriorFlag(); resetWallPaletteFlag(false);
  const feature = { type: 'Feature' as const, properties: { id: 'double-door-regression', height: 14, minHeight: 0, facade: 'c19-priorBrickRed', facadeStyle: 'c19', constructionYear: 1890, shopQuiet: true }, geometry: { type: 'Polygon', coordinates: [[ll(0, 0), ll(7, 0), ll(7, 12), ll(0, 12), ll(0, 0)]] } };
  try {
    for (const look of ['photo'] as const) {
      const contexts: ExtraContext[] = [];
      extraUsage.record = c => { if (c.layout.doorBays.length) contexts.push(c); };
      buildFeatureChunk([feature], look, 'extras', new Float32Array([-20, -4, 20, -4]));
      assert.ok(contexts.length, `${look}: entrance context reached the extras builder`);
      for (const c of contexts) {
        assert.ok(c.openings, `${look}: exact texture openings supplied`);
        const expected = 0.14 + 59 / 520;
        assert.ok(Math.abs(c.openings.door.axis - expected) < 1e-9, `${look}: entrance details align with the painted door`);
        const sink = new ExtraSink(9999), d = doorSpan(c)!;
        WALL_COMPONENTS.find(comp => comp.id === 'portiek')!.build(c, sink, 0.4);
        assert.ok(!sink.tris.some(t => t.p.every(p => p[2] > c.base + 0.8 && p[2] < d.z1 - 0.1) && Math.min(...t.p.map(p => p[0])) < d.x && Math.max(...t.p.map(p => p[0])) > d.x), 'entrance trim does not add another opaque door leaf');
      }
    }
    // Palette v4: the painted door cell, and the extras still follow the painter.
    // The dice drew this lone fixture its paint; since the brick refit (look/wallFit.ts) an unmeasured house draws brick, so
    // the block pins the refit off, as it pins the palette.
    resetWallPaletteFlag(true); fit.__canalRecallWallFit = false;
    const paintedFeature = { ...feature, properties: { ...feature.properties, id: 'painted-door-regression-9' } };
    const contexts: ExtraContext[] = [];
    extraUsage.record = c => { if (c.layout.doorBays.length) contexts.push(c); };
    buildFeatureChunk([paintedFeature], 'photo', 'extras', new Float32Array([-20, -4, 20, -4]));
    const cell = BAY_ENTRIES[paintedLayers('c19')!.groundDoor];
    const paintedDoor = bayVariantOpenings({ ...bayVariant(cell), kind: 'upper' }, 'photo').door;
    assert.ok(contexts.length, 'v4: entrance context reached the extras builder');
    for (const c of contexts) assert.ok(Math.abs(c.openings!.door.axis - paintedDoor.axis) < 1e-9 && Math.abs(c.openings!.door.width - paintedDoor.width) < 1e-9, 'v4: entrance details align with the painted door cell');
  } finally {
    extraUsage.record = null; delete fit.__canalRecallWallFit;
    if (priorEnv === undefined) delete process.env.STRUCTURE_PRIOR; else process.env.STRUCTURE_PRIOR = priorEnv;
    resetStructurePriorFlag(); resetWallPaletteFlag();
  }
}

// Parts that sit inside an opening the mesher cuts in the brick (threeBuildingMesh.ts warehousePlain): how deep that
// opening is (m). Every other part stays within 0.1 m of the wall plane.
const CUT_DEPTH_M: Partial<Record<string, number>> = { 'row-warehouse-bay': 0.26 };
for (const comp of WALL_COMPONENTS) {
  const generic = comp.styles.filter(st => chanceFor(comp.p, st) > 0);
  const explicit = EXPLICIT_COMPONENTS[comp.id];
  const forced = FORCED_ONLY.has(comp.id);
  assert.ok(generic.length > 0 || explicit || forced, `${comp.id} has generic selection or an explicit recipe fixture`);
  if (forced) assert.equal(generic.length, 0, `${comp.id} is never selected by generic probability`);
  if (explicit) assert.equal(generic.length, 0, `${comp.id} is never selected by generic probability`);
  const live = explicit || forced ? comp.styles : generic;
  for (const style of live) {
    const c = componentWall(comp.id, style), sink = new ExtraSink(9999);
    comp.build(c, sink, 0.4);
    assert.ok(sink.tris.length > 0, `${comp.id} builds geometry on a ${style} wall`);
    finite(sink, comp.id);
    // In frame: along the wall (a hair past its ends), out at most a bike's length, from the
    // pavement to the roofline plus the component's declared rise.
    // Ornaments stay on their own wall; furniture (a double stoop, a bench) may overhang the end a little.
    const rise = comp.rise ?? 0.6, slack = ORNAMENT_COMPONENTS.includes(comp) ? 0.06 : 0.4;
    for (const t of sink.tris) for (const p of t.p) {
      const along = p[0], out = -p[1];
      assert.ok(along >= -slack && along <= c.f.len + slack, `${comp.id}/${style}: along ${along}`);
      assert.ok(out >= -(CUT_DEPTH_M[comp.id] ?? 0.1) - 1e-6 && out <= 2.0, `${comp.id}/${style}: out ${out}`);
      assert.ok(p[2] >= -0.01 && p[2] <= c.top + rise + 1e-6, `${comp.id}/${style}: height ${p[2]}`);
    }
    if (forced) {
      const stated = { ...c, registerForce: [comp.id] };
      // A row street wall's budget is raised by buildingWallExtras (EXTRA_BUDGET.rowWall), and so is a stated post-war front's; the check's sink mirrors it.
      const budget = comp.id.startsWith('row-') || STATED_FRONT[comp.id] ? EXTRA_BUDGET.building + 2 * EXTRA_BUDGET.rowWall : EXTRA_BUDGET.building;
      assert.ok(wallExtras(stated, new ExtraSink(budget)).includes(comp.id), `${comp.id}/${style}: a stated force draws it`);
      assert.ok(!wallExtras(c, new ExtraSink(EXTRA_BUDGET.building)).includes(comp.id), `${comp.id}/${style}: unstated, never drawn`);
    }
    if (explicit) {
      const a = new ExtraSink(EXTRA_BUDGET.building), b = new ExtraSink(EXTRA_BUDGET.building);
      const used = wallExtras(c, a);
      assert.equal(used[0], comp.id, `${comp.id}/${style}: recipe selects its defining assembly first`);
      assert.deepEqual(wallExtras(c, b), used, `${comp.id}/${style}: deterministic selection`);
      assert.deepEqual(b.tris, a.tris, `${comp.id}/${style}: deterministic geometry`);
      assert.deepEqual(a.tris.slice(0, sink.tris.length), sink.tris, `${comp.id}/${style}: dispatcher retains the complete checked assembly`);
      assert.ok(a.tris.length > 0 && a.tris.length <= EXTRA_BUDGET.wall, `${comp.id}/${style}: dispatched geometry fits wall budget`);
      finite(a, `${comp.id}/${style}: dispatched`);
      const ordinary = { ...c, recipe: { ...explicit, facadeAssembly: undefined } };
      const absent = new ExtraSink(9999);
      comp.build(ordinary, absent, 0.4);
      assert.equal(absent.tris.length, 0, `${comp.id}/${style}: builder requires explicit assembly`);
      assert.ok(!wallExtras(ordinary, new ExtraSink(EXTRA_BUDGET.building)).includes(comp.id), `${comp.id}/${style}: recipe without assembly does not select it`);
    }
  }
  if (DOOR_ITEMS.includes(comp.id)) {
    const sink = new ExtraSink(9999);
    comp.build(wall(live[0], 'h1', { layout: { ...wall(live[0]).layout, doorBays: [] } }), sink, 0.4);
    assert.equal(sink.tris.length, 0, `${comp.id} needs a door`);
  }
}
// User report 2026-10-03 (Nassaukade, screenshots): heavy cornices and stray objects by the stoops.
{
  const outOf = (id: string, style: FacadeStyle, over: Partial<ExtraContext> = {}) => {
    const sink = new ExtraSink(9999); WALL_COMPONENTS.find(c => c.id === id)!.build(wall(style, 'h1', over), sink, 0.4);
    return { sink, out: Math.max(0, ...sink.tris.flatMap(t => t.p.map(p => -p[1]))) };
  };
  for (const id of ['kroonlijst', 'console-cornice', 'cornice-brackets']) assert.ok(outOf(id, 'c19').out <= 0.42, `${id} projects at most 0.42 m (${outOf(id, 'c19').out})`);
  assert.equal(outOf('geveltuin', 'canal', { shopfront: true }).sink.tris.length, 0, 'no facade garden in front of a shop window');
  assert.ok(Math.max(...outOf('geveltuin', 'canal').sink.tris.flatMap(t => t.p.map(p => p[2]))) <= 1.15, 'facade garden plants stay low (no green posts)');
  // The light-well railing is bars, not a plate: no triangle wider than a rail is 0.75 m tall.
  const well = outOf('basement-well', 'canal').sink;
  assert.ok(well.tris.every(t => { const xs = t.p.map(p => p[0]), zs = t.p.map(p => p[2]); return Math.max(...xs) - Math.min(...xs) < 0.1 || Math.max(...zs) - Math.min(...zs) < 0.1; }), 'basement railing is openwork');
}
// User report 2026-10-03 ("awful imposing extrusions on our canal house grammar"): on canal, c19 and school
// fronts nothing above the ground floor sticks out more than 0.6 m, except thin hoist beams and flagpoles.
{
  const THIN = new Set(['hoist-beam', 'hoist-hood', 'house-flag', 'scaffolding']);
  for (const style of ['canal', 'c19', 'school'] as FacadeStyle[]) for (const comp of WALL_COMPONENTS) {
    if (THIN.has(comp.id) || !comp.styles.includes(style) || (chanceFor(comp.p, style) <= 0 && !EXPLICIT_COMPONENTS[comp.id])) continue;
    const c = componentWall(comp.id, style), sink = new ExtraSink(9999); comp.build(c, sink, 0.4);
    const out = Math.max(0, ...sink.tris.flatMap(t => t.p.filter(p => p[2] > c.base + c.layout.groundM + 0.05).map(p => -p[1])));
    assert.ok(out <= 0.6, `${comp.id} on a ${style} front sticks out ${out.toFixed(2)} m above the ground floor`);
  }
}
// User report 2026-10-03 ("bunch of weird artifacts here too"): no pickets on the pavement.
{
  const ids = new Set(WALL_COMPONENTS.map(c => c.id));
  for (const gone of ['parked-bikes', 'bike-racks', 'stoop-railing']) assert.ok(!ids.has(gone), `${gone} is not drawn per facade`);
  for (const id of ['basement-well', 'bench', 'geveltuin']) {
    const sink = new ExtraSink(9999); WALL_COMPONENTS.find(c => c.id === id)!.build(wall('canal', 'h1', { shopfront: true }), sink, 0.4);
    assert.equal(sink.tris.length, 0, `${id} never stands in front of a shop window`);
  }
}
for (const comp of ROOF_COMPONENTS) {
  const sink = new ExtraSink(9999);
  comp.build({ id: 'r', style: comp.styles[0], rect: { cx: 0, cy: 0, ux: 1, uy: 0, len: 12, wid: 9 }, z: 14, wallHex: '#a4523b' }, sink, 0.4);
  assert.ok(sink.tris.length > 0, `${comp.id} builds geometry on a roof`);
  finite(sink, comp.id);
  for (const t of sink.tris) for (const p of t.p) assert.ok(p[2] >= 14 - 1e-6, `${comp.id}: on the roof`);
}

// Dressing lands on the openings: sills under the windows, the surround round the door.
{
  const c = wall('canal', 'b3'), w = windowSpans(c, 0), d = doorSpan(c)!;
  assert.equal(w.length, 2 * bayLookOpenings('b3', 'canal').upper.axes.length, 'a window span per painted window');
  assert.ok(w.every(s => s.z0 > c.layout.groundM && s.z1 < c.layout.groundM + c.layout.storeyM), 'first-storey windows inside the first storey');
  assert.ok(d.x > 0 && d.x < 5 && d.z1 < c.layout.groundM, 'door inside its bay and the ground floor');
}

// Ornaments are all or nothing: a cornice that does not fit is dropped whole.
{
  const kroon = ORNAMENT_COMPONENTS.find(c => c.id === 'kroonlijst')!, full = new ExtraSink(9999);
  kroon.build(wall('canal'), full, 0.4);
  const small = new ExtraSink(full.tris.length - 1);
  small.begin(); kroon.build(wall('canal'), small, 0.4);
  assert.equal(small.commit(), false, 'kroonlijst over budget is refused');
  assert.equal(small.tris.length, 0, 'and leaves nothing behind');
}

// Deterministic and budgeted.
const a = new ExtraSink(EXTRA_BUDGET.building), b = new ExtraSink(EXTRA_BUDGET.building);
assert.deepEqual(wallExtras(wall('canal', 'x7'), a), wallExtras(wall('canal', 'x7'), b));
let maxStreet = 0, maxSide = 0;
const seen = new Set<string>();
for (let i = 0; i < 3000; i++) {
  const style = STYLES[i % 6], period = i % 7 === 0 ? 'c19' as const : undefined;
  const s = new ExtraSink(EXTRA_BUDGET.building), streetWall = wall(style, `b${i}`, { period, layout: { ...wall(style).layout, storeys: 2 + (i % 5), bays: 1 + (i % 3) }, f: { ...wall(style).f, len: 5 + (i % 4) * 3 }, ...(Math.floor(i / 6) % 3 === 0 ? { streetCornerEnds: { start: Math.floor(i / 6) % 2 === 0, end: Math.floor(i / 6) % 2 === 1 } } : {}) });
  for (const id of wallExtras(streetWall, s)) seen.add(id);
  maxStreet = Math.max(maxStreet, s.tris.length);
  const back = new ExtraSink(EXTRA_BUDGET.building);
  for (const id of wallExtras({ ...streetWall, wallKey: '9,9', layout: { ...streetWall.layout, doorBays: [] }, streetSide: false }, back)) seen.add(id);
  maxSide = Math.max(maxSide, back.tris.length);
}
assert.ok(maxStreet <= EXTRA_BUDGET.wall, `street wall budget holds (${maxStreet})`);
assert.ok(maxSide <= EXTRA_BUDGET.sideWall, `side wall budget holds (${maxSide})`);
// Feedback 44bcbb1e: the diced house flag (no source) is off by default (shopProps/flags.ts noHouseFlagDiceOn).
const NO_FLAG_DICE = noHouseFlagDiceOn();
if (NO_FLAG_DICE) assert.ok(!seen.has('house-flag'), 'house-flag is never diced (44bcbb1e)');
const unseen = WALL_COMPONENTS.filter(c => !EXPLICIT_COMPONENTS[c.id] && !FORCED_ONLY.has(c.id) && !(NO_FLAG_DICE && c.id === 'house-flag')).map(c => c.id).filter(id => !seen.has(id));
assert.deepEqual(unseen, [], `every generic wall component appears in a 3000-wall sample`);
for (const id of FORCED_ONLY) assert.ok(!seen.has(id), `${id} never appears in the generic 3000-wall sample (register-forced only)`);
for (const id of Object.keys(EXPLICIT_COMPONENTS)) {
  assert.ok(WALL_COMPONENTS.some(c => c.id === id), `${id}: explicit fixture names an existing component`);
  assert.ok(!seen.has(id), `${id} never appears in the generic 3000-wall sample`);
}

// A 19th-century house laid out as a canal house (the bay looks) gets 19th-century ornament and keeps canal furniture.
{
  const got = new Set<string>();
  for (let i = 0; i < 400; i++) for (const id of wallExtras(wall('canal', `p${i}`, { period: 'c19' }), new ExtraSink(EXTRA_BUDGET.building))) got.add(id);
  for (const id of ['iron-balconies', 'stucco-hoods', 'console-cornice', 'stoop', 'hoist-beam']) assert.ok(got.has(id), `c19 period on a canal layout gets ${id}`);
  assert.ok(!got.has('warehouse-shutters'), 'but not canal-only ornament');
}

// Walls mode carries no extras; extras mode carries only extras, within the building budget.
const origin = { lng: 4.9, lat: 52.37 }, kx = 111_320 * Math.cos(origin.lat * Math.PI / 180), ky = 110_540;
const ring = [[0, 0], [10, 0], [10, 12], [0, 12], [0, 0]].map(([x, y]) => [origin.lng + x / kx, origin.lat + y / ky]);
const houses: MeshBuilding[] = Array.from({ length: 40 }, (_, i) => ({ id: `e${i}`, polygons: [[ring]], heightM: 14, minHeightM: 0, style: 'canal', wallHex: '#a4523b', plainLayer: 3, lid: { hex: '#888888', flatLayer: 7 }, extras: true }));
const walls = buildChunk(houses, origin), extras = buildChunk(houses, origin, 'extras'), plain = buildChunk(houses.map(h => ({ ...h, extras: false })), origin);
assert.equal(walls.vertexCount, plain.vertexCount, 'walls mode ignores extras');
assert.ok(extras.vertexCount > 0, 'extras mode has extras');
const tris = extras.vertexCount / 3 | 0;
// Each of a house's four walls may add its door's step (doorFoot.ts) on top.
assert.ok(tris <= 40 * (EXTRA_BUDGET.building + 4 * DOOR_FOOT.tris), `building budget holds (${tris} for 40)`);
console.log(`facade extras: ok (${COMPONENT_COUNT} components, ${ORNAMENT_COMPONENTS.length} ornaments, ${tris} triangles for 40 houses; max street wall ${maxStreet}, side wall ${maxSide})`);
