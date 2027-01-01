// Lane street-leftovers-20261211: the named regressions of the 2026-12-11 street notes nobody owned (feedback triage
// causes 4, 10, 13, 15): the kerb wedge (92c11038, 82a2c4e9), the Brederodestraat klinkers (3802ecd9), the Kinkerstraat
// tram rails (df3df7f5), the Hennetjesbrug's piers (fd835ca9) and the street-furniture clearance (9a4d3e2c).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GROUND_TRIALS, TRIAL_DEFAULTS_ON, trialOn } from './groundFixes.js';
import { RAIL_LIGHT_M, RAIL_LIGHT_TOWARD, railLightTone } from './railLight.js';
import { buildStreets, prepareWays, RAIL_GROOVE_M } from './streets.js';
import { CLASSIC_ONE_SPAN_M } from './bridgeBelt.js';
import { GroundStore } from './groundStore.js';
import { buildCell } from './groundCell.js';
import { RoadIndex, buildRoadSurfaces, kerbShadowTint, kerbShadowEnds, KERB_FACE_BOTTOM, DRAPE_MISS_M } from './roadSurfaces.js';
import { LIFT } from './streets.js';
import { clearFurniture, furnitureClearOn, DUPLICATE_M, FOOTPRINT_M, CLEAR_GAP_M, type ClearanceStats } from '../streetFurniture/clearance.js';
import type { FurnitureInstance } from '../streetFurniture/placement.js';

const ROOT = 'public/data/extracts/amsterdam';
const read = async (path: string) => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const KX = 111320 * Math.cos(52.37 * Math.PI / 180), KY = 110540;
const at = (lng: number, lat: number): [number, number] => [(lng - 4.9) * KX, (lat - 52.37) * KY];

test('railLight and classicSpan are on by default since 12-12 (=0 off: the build as before); surveySurface stays opt-in', () => {
  for (const t of ['railLight', 'classicSpan'] as const) {
    assert.ok((GROUND_TRIALS as readonly string[]).includes(t));
    assert.equal(TRIAL_DEFAULTS_ON.has(t), true);
    assert.equal(trialOn(undefined, t), true);
    assert.equal(trialOn({ [t]: false }, t), false);
  }
  assert.ok((GROUND_TRIALS as readonly string[]).includes('surveySurface'));
  assert.equal(TRIAL_DEFAULTS_ON.has('surveySurface'), false);
  assert.equal(trialOn(undefined, 'surveySurface'), false);
  assert.equal(trialOn({ surveySurface: true }, 'surveySurface'), true);
});

test('df3df7f5 Kinkerstraat: railLight draws the rails thinner, lighter than the groove and still darker than the asphalt', () => {
  assert.ok(RAIL_LIGHT_M < RAIL_GROOVE_M);
  const groove = [0x5e, 0x5b, 0x56], asphalt = [146, 144, 137];
  const t = railLightTone(groove, asphalt);
  const luma = (c: readonly number[]) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  assert.ok(luma(t) > luma(groove) && luma(t) < luma(asphalt), `${t}`);
  assert.ok(Math.abs(luma(t) - (luma(groove) + (luma(asphalt) - luma(groove)) * RAIL_LIGHT_TOWARD)) < 1);
  // A two-track tram street: four rails; the strip is RAIL_LIGHT_M wide with the trial, RAIL_GROOVE_M without.
  const [way] = prepareWays([{ id: 1, tags: { highway: 'tertiary', embedded_rails: 'tram' }, g: [[4.9, 52.37], [4.9 + 40 / KX, 52.37]] } as never], ([lng, lat]) => at(lng, lat));
  const width = (m: { positions: number[] }) => { let lo = Infinity, hi = -Infinity; for (let i = 1; i < m.positions.length; i += 3) if (m.positions[i] > 0.5) { lo = Math.min(lo, m.positions[i]); hi = Math.max(hi, m.positions[i]); } return hi - lo; };
  const before = buildStreets([way], () => 0, { markings: false }), again = buildStreets([way], () => 0, { markings: false });
  const after = buildStreets([way], () => 0, { markings: false, railM: RAIL_LIGHT_M });
  assert.deepEqual(before.tram.positions, again.tram.positions);
  assert.ok(before.tram.positions.length > 0);
  assert.equal(after.tram.positions.length, before.tram.positions.length);
  assert.ok(Math.abs(width(before.tram) - RAIL_GROOVE_M) < 1e-3 || width(before.tram) > RAIL_GROOVE_M, `${width(before.tram)}`);
  assert.ok(Math.abs(width(before.tram) - width(after.tram) - (RAIL_GROOVE_M - RAIL_LIGHT_M)) < 1e-3, `${width(before.tram)} → ${width(after.tram)}`);
});

/** The kerb shadow's area (m², triangles with a darkened vertex) within `r` m of a point, on a published road cell. */
async function kerbShadowArea(lng: number, lat: number, kerbGutter: boolean, r = 15): Promise<{ area: number; faceBottom: number }> {
  const store = new GroundStore(read, { roads: true });
  await store.init();
  const [x, y] = at(lng, lat);
  const key = [...store.roadCells].find(k => { const c = store.cellRect(k); return c[0] <= x && c[2] >= x && c[1] <= y && c[3] >= y; })!;
  assert.ok(key, `a road cell under ${lng},${lat}`);
  const cell = await store.roadCell(key);
  const { layers } = buildRoadSurfaces(cell!, new RoadIndex([cell!]), { height: () => 0, deckHeight: () => 0, deckWeight: () => 0, overWater: () => false, lod: 0, kerbGutter });
  const m = layers.kerb!, tint = kerbShadowTint(), ends = kerbShadowEnds();
  const dark = (i: number) => Object.values(ends).some(e => e && Math.max(...[0, 1, 2].map(k => (e[k] - m.colors![i * 3 + k]) / Math.max(1e-6, e[k] - tint[k]))) > 0.25);
  let area = 0, faceBottom = Infinity;
  for (let t = 0; t < m.indices.length; t += 3) {
    const [a, b, c] = [m.indices[t], m.indices[t + 1], m.indices[t + 2]];
    const P = (i: number) => [m.positions[i * 3], m.positions[i * 3 + 1], m.positions[i * 3 + 2]];
    const [pa, pb, pc] = [P(a), P(b), P(c)];
    if (Math.hypot(pa[0] - x, pa[1] - y) > r) continue;
    faceBottom = Math.min(faceBottom, pa[2], pb[2], pc[2]);
    if (!(dark(a) || dark(b) || dark(c))) continue;
    area += Math.abs((pb[0] - pa[0]) * (pc[1] - pa[1]) - (pc[0] - pa[0]) * (pb[1] - pa[1])) / 2;
  }
  return { area, faceBottom };
}

test('92c11038 De Clercqstraat / 82a2c4e9 Nicolaas Beetsstraat: the kerb wedge is the old shadow ramp; kerbGutter (default) shades the face instead, and the kerb face ends in the ground', async () => {
  assert.equal(trialOn(undefined, 'kerbGutter'), true);
  // The note poses' rider points (the note's camera centre plus the rider's offset, note-pose-shots.mjs).
  for (const [name, lng, lat] of [['92c11038', 4.872798, 52.371568], ['82a2c4e9', 4.867557, 52.362581]] as const) {
    const off = await kerbShadowArea(lng, lat, false), on = await kerbShadowArea(lng, lat, true);
    assert.ok(off.area > 0, `${name}: the pin still sees kerb shadow`);
    // The ramp was KERB_SHADOW_M (0.45 m) of darkening on the road; the shade is on the upright face now and covers no road.
    assert.ok(on.area < 0.01, `${name}: ${on.area.toFixed(1)} m² vs ${off.area.toFixed(1)} m²`);
    // The face goes on into the ground, hidden by the street, so no sky shows under it where a triangle lies a little low.
    assert.ok(on.faceBottom >= KERB_FACE_BOTTOM - 1e-6 && LIFT.carriageway - KERB_FACE_BOTTOM >= DRAPE_MISS_M && LIFT.carriageway - KERB_FACE_BOTTOM <= 0.12, `${name}: face bottom ${on.faceBottom}`);
  }
});

test('3802ecd9 Brederodestraat: BGT surveys the carriageway as open paving (klinker), as the 2025 panorama shows', async () => {
  const store = new GroundStore(read, { roads: true });
  await store.init();
  const [x, y] = at(4.86706, 52.36196);
  const keys = [...store.roadCells].filter(k => { const r = store.cellRect(k); return r[0] <= x && r[2] >= x && r[1] <= y && r[3] >= y; });
  const idx = new RoadIndex(await Promise.all(keys.map(k => store.roadCell(k))));
  assert.equal(idx.classAt(x + 4, y, false), 'carriage');
  assert.equal(idx.meshAt(x + 4, y, false), 'klinker');
  // Kinkerstraat at the Nassaukade (df3df7f5) is asphalt in the survey.
  const [kx, ky] = at(4.87078, 52.36684);
  const kk = [...store.roadCells].filter(k => { const r = store.cellRect(k); return r[0] <= kx && r[2] >= kx && r[1] <= ky && r[3] >= ky; });
  assert.equal(new RoadIndex(await Promise.all(kk.map(k => store.roadCell(k)))).meshAt(kx + 2, ky, false), 'asphalt');
});

test('fd835ca9 Hennetjesbrug (BRU0179): classicSpan spans its water in one, no bay piers; off: the two piers as before', async () => {
  const piers = async (trials: { classicSpan: boolean }) => {
    const store = new GroundStore(read, { roads: true, trials, quayHeads: false });
    await store.init();
    const [x, y] = at(4.866720, 52.363774);
    let key: string | undefined;
    for (const k of [...store.osmCells].filter(k => { const r = store.cellRect(k); return r[0] - 60 <= x && r[2] + 60 >= x && r[1] - 60 <= y && r[3] + 60 >= y; }).sort()) {
      await store.prepareCell(k);
      if (store.decks(k).some(d => d.profile.id === 'BRU0179')) { key = k; break; }
    }
    assert.ok(key, 'BRU0179 placed in a cell');
    // As before 2026-12-26: since then no beam bridge gets a pier the survey does not have (surveyedPiers), and this one spans 10.5 m between its quay heads.
    const built = buildCell({ ...await store.cellInput(key, 0), surveyedPiers: false });
    const d = built.stats.bridges.decks?.find(b => b.id === 'BRU0179');
    assert.ok(d, 'BRU0179 built in its cell');
    return d;
  };
  const off = await piers({ classicSpan: false }), on = await piers({ classicSpan: true });
  assert.equal(off.kind, 'girder');
  assert.ok(off.piers >= 1, `off: ${off.piers} piers`);
  assert.equal(on.kind, 'girder');
  assert.equal(on.piers, 0);
  assert.ok(CLASSIC_ONE_SPAN_M >= 21.1, 'the mask water under BRU0179 measures 21.06 m');
});

const inst = (model: FurnitureInstance['model'], id: string, x: number, y: number): FurnitureInstance => ({ model, id, lng: 4.9 + x / KX, lat: 52.37 + y / KY, yaw: 0, scale: 1, slotHex: null });
const metres = (a: FurnitureInstance, b: FurnitureInstance) => Math.hypot((a.lng - b.lng) * KX, (a.lat - b.lat) * KY);

test('furnitureClear is on by default since 12-12; ?furnitureClear=0 / FURNITURE_CLEAR=0 turn it off', () => {
  const g = globalThis as { location?: { search?: string } }, prevLoc = g.location, prevEnv = process.env.FURNITURE_CLEAR;
  try {
    delete process.env.FURNITURE_CLEAR;
    g.location = { search: '' }; assert.equal(furnitureClearOn(), true);
    g.location = { search: '?furnitureClear=1' }; assert.equal(furnitureClearOn(), true);
    g.location = { search: '?x=2&furnitureClear=0' }; assert.equal(furnitureClearOn(), false);
    g.location = { search: '' }; process.env.FURNITURE_CLEAR = '0'; assert.equal(furnitureClearOn(), false);
  } finally {
    g.location = prevLoc;
    if (prevEnv === undefined) delete process.env.FURNITURE_CLEAR; else process.env.FURNITURE_CLEAR = prevEnv;
  }
});

test('street-furniture clearance: a hoop pushed out of a lamp, two racks unmeshed, a lamp mapped twice drawn once, the rest untouched', () => {
  const lamp = inst('lamp-pole', 'L1', 0, 0), dup = inst('lamp-pole', 'L2', 0.05, 0), far = inst('bin', 'B9', 30, 30);
  const hoopIn = inst('bike-rack', 'R1#0', 0.2, 0), rowMate = inst('bike-rack', 'R1#1', 1.1, 0);
  const other = inst('bike-rack', 'R2#0', 1.3, 0.1);
  const c1 = inst('container-bg', 'C1', 10, 0), c2 = inst('container-bg', 'C2', 12.26, 0);
  const stats: ClearanceStats = { overlaps: 0, moved: 0, fixedPairs: 0, duplicates: 0 };
  const out = clearFurniture([lamp, dup, hoopIn, rowMate, other, c1, c2, far], stats);
  assert.equal(out.length, 7, 'the duplicate lamp dropped');
  assert.ok(!out.some(i => i.id === 'L2'));
  assert.equal(stats.duplicates, 1);
  // Untouched instances are the same objects.
  for (const i of [lamp, rowMate, c1, c2, far]) assert.ok(out.includes(i), i.id);
  const moved = out.find(i => i.id === 'R1#0')!;
  assert.ok(metres(moved, lamp) >= FOOTPRINT_M['bike-rack'] + FOOTPRINT_M['lamp-pole'] + CLEAR_GAP_M - 1e-3);
  const r2 = out.find(i => i.id === 'R2#0')!;
  for (const h of out.filter(i => i.id.startsWith('R1#'))) assert.ok(metres(r2, h) >= 2 * FOOTPRINT_M['bike-rack'] - 1e-3, `${h.id} ${metres(r2, h)}`);
  // Rack-mates and container rows never push each other.
  assert.ok(metres(rowMate, out.find(i => i.id === 'R1#1')!) === 0);
  assert.ok(DUPLICATE_M < FOOTPRINT_M['lamp-pole'] * 3);
});

test('street-furniture clearance pinned on the published tile: the lamp pair mapped on one point (4.745510, 52.385239) draws once', async () => {
  const { alignContainerRows, instancesOf } = await import('../streetFurniture/placement.js');
  const { readdirSync } = await import('node:fs');
  const dir = join(ROOT, 'street-furniture/tiles');
  const ids = ['bgt-G0394.5ad985a2784744c8b96af926ddc2e79c', 'bgt-G0394.6aff985c1e9349e1b00221b8cf4c6df0'];
  for (const f of readdirSync(dir)) {
    const data = JSON.parse(gunzipSync(readFileSync(join(dir, f))).toString());
    if (!data.items.some((r: { id: string }) => ids.includes(r.id))) continue;
    const list = alignContainerRows(data.items).flatMap(r => instancesOf(r));
    assert.equal(list.filter(i => ids.includes(i.id)).length, 2);
    assert.equal(clearFurniture(list).filter(i => ids.includes(i.id)).length, 1);
    return;
  }
  assert.fail('the pinned lamps are no longer in the extract');
});

test('3802ecd9 surveySurface: an unsurveyed stretch takes the material the survey gives its own way; no say keeps the prior', async () => {
  const { surveyedCarriageMesh, SURVEY_VOTE_SHARE } = await import('./surveySurface.js');
  assert.equal(trialOn(undefined, 'surveySurface'), false);
  // A way along y = 0 from x = 0 to 100: asphalt rijbaan 3 m off its line for x < 60, nothing beyond.
  const probe = (mesh: (x: number) => string | null) => ({ classAt: (x: number, y: number) => (Math.abs(y - 3) < 1.5 && mesh(x) ? 'carriage' : null), meshAt: (x: number, y: number) => (Math.abs(y - 3) < 1.5 ? mesh(x) : null) });
  const line: [number, number][] = [[0, 0], [100, 0]];
  assert.equal(surveyedCarriageMesh(line, probe(x => (x < 60 ? 'asphalt' : null))), 'asphalt');
  assert.equal(surveyedCarriageMesh(line, probe(x => (x < 60 ? 'klinker' : null))), 'klinker');
  assert.equal(surveyedCarriageMesh(line, probe(() => null)), null);
  // A split vote under SURVEY_VOTE_SHARE has no say.
  assert.ok(SURVEY_VOTE_SHARE > 0.5);
  assert.equal(surveyedCarriageMesh(line, probe(x => (x < 50 ? 'asphalt' : 'klinker'))), null);
  // In the street pass: a residential way (prior klinker) beside an asphalt survey polygon draws asphalt with the trial only.
  const [way] = prepareWays([{ id: 7, tags: { highway: 'residential' }, g: [[4.9, 52.37], [4.9 + 60 / KX, 52.37]] } as never], ([lng, lat]) => at(lng, lat));
  const index = { ...probe(() => 'asphalt'), onRoad: () => false, find: () => -1, findAtLevel: () => -1, plateauAt: () => false } as never;
  const roads = { index, covered: new Set<number>() } as never;
  const off = buildStreets([way], () => 0, { markings: false, roads }), on = buildStreets([way], () => 0, { markings: false, roads, surveySurface: true });
  assert.ok(off.klinker.positions.length > 0 && off.asphalt.positions.length === 0);
  assert.ok(on.asphalt.positions.length > 0 && on.klinker.positions.length === 0);
  assert.deepEqual(on.asphalt.positions, off.klinker.positions);
});
