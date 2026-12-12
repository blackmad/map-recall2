// Lane canal-stoops (`?stoops=1`): panorama-read stoops, hardstone, the landing-face souterrain window; byte-identical off.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STOOPS_DEFAULT, STOOP_HARDSTONE, resetStoops, stoopsEnabled } from './canalStoops.ts';
import { STOOP_READ_SOURCE, registerStoopWords, stoopReadIntent, stripStoopRead, type StoopRead } from './stoopEvidence.ts';
import { fromRegisterFacts, fromStoopRead } from './houseSpec/adapters.ts';
import { fieldSources, resolveSpecs } from './houseSpec/resolve.ts';
import { validateSpec, type HouseSpec } from './houseSpec/spec.ts';
import { specView } from './houseSpec/view.ts';
import { houseSpecPatch } from './houseSpec/decorate.ts';
import { planStoop, STOOP_FLIGHTS } from './buildingRecipe/stoop.ts';
import { STOOP_MEETS_DOOR, genericStoopPlan, landingFrontWindow, streamStoopTris } from './stoopExtra.ts';
import { EXTRA_BUDGET, ExtraSink, buildingWallExtras, extraUsage, type ExtraContext } from './facadeExtras.ts';
import { RAISED_DOOR, RAISED_DOOR_DESIGN, raisedDoorDesigned } from './stoopDoorStep.ts';
import { doorSpan } from './facadeOrnaments.ts';
import { withWorkerFlags } from './engine/workerPool.ts';

const PAND = '0363100012172281'; // Keizersgracht 409: side-right flight, souterrain window in the landing face
const read = (over: Partial<StoopRead> = {}): StoopRead => ({ pandId: PAND, stoop: true, flight: 'side-right', steps: 6, under: 'window', rail: 'iron', railStyle: 'plain', confidence: 0.9, views: [{ panoId: 'recording_2025-06-16_04-42-37_00844', date: '2025-06-16', side: 'l' }], reader: 'test', ...over });
const record = (parts: HouseSpec[]) => { const spec = resolveSpecs(parts); return { d: spec.design as Record<string, unknown>, s: fieldSources(spec), r: 'generic' as const, v: specView(spec) }; };
const register = (stoop: boolean) => fromRegisterFacts({ nr: '2343', gable: 'cornice', ...(stoop ? { elements: [{ key: 'stoop', term: 'stoep' }] } : {}) } as never, '2343', PAND);

test('flag: off by default; ?stoops=1 or STOOPS=1 on', () => {
  assert.equal(STOOPS_DEFAULT, false);
  assert.equal(stoopsEnabled(null, null), false);
  assert.equal(stoopsEnabled('?stoops=1', null), true);
  assert.equal(stoopsEnabled('?stoops=0', '1'), false);
  assert.equal(stoopsEnabled(null, '1'), true);
  assert.match(STOOP_HARDSTONE, /^#[0-9a-f]{6}$/);
});

test('register words: stoep, stoephek, bordes, stone flight, souterrain', () => {
  assert.deepEqual(registerStoopWords('Pand met halsgevel (XVIIIa). Versierde stoep.'), ['stoep']);
  assert.deepEqual(registerStoopWords('Deur en -kalf XIX A. Stoephek XXa.'), ['stoephek']);
  assert.deepEqual(registerStoopWords('de buiten de rooilijn uitspringende natuurstenen trap naar het souterrain'), ['stoeptrap', 'souterrain']);
  assert.deepEqual(registerStoopWords('Pand met trapgevel (XVII).'), []);
});

test('a read becomes basement stoop + fields at vision-judge; a "no" read basement none; low confidence nothing', () => {
  const s = validateSpec(fromStoopRead(read())!);
  assert.equal((s.design.fronts![0] as Record<string, unknown>).basement, 'stoop');
  assert.deepEqual((s.design.fronts![0] as Record<string, unknown>).stoop, { flight: 'side-right', steps: 6, under: 'window', rail: 'iron', railStyle: 'plain' });
  assert.equal(s.provenance['fronts/0/basement'].source, STOOP_READ_SOURCE);
  assert.equal((validateSpec(fromStoopRead(read({ stoop: false }))!).design.fronts![0] as Record<string, unknown>).basement, 'none');
  assert.equal(fromStoopRead(read({ confidence: 0.5 })), null);
  assert.deepEqual(stoopReadIntent(read({ rail: 'stone', railStyle: 'ornate', steps: 30 })), { flight: 'side-right', under: 'window', rail: 'stone' });
});

test('view: a read goes to stoopRead, never to stoop; a register stoop keeps stoop {} and gains the read fields', () => {
  const only = specView(resolveSpecs([fromStoopRead(read())!]));
  assert.equal(only.stoop, undefined);
  assert.deepEqual(only.stoopRead, { flight: 'side-right', steps: 6, under: 'window', rail: 'iron', railStyle: 'plain' });
  const both = specView(resolveSpecs([register(true), fromStoopRead(read())!]));
  assert.deepEqual(both.stoop, {});
  assert.equal(both.src.stoop, 'monument-text');
  assert.equal((both.stoopRead as { flight: string }).flight, 'side-right');
  assert.equal(specView(resolveSpecs([fromStoopRead(read({ stoop: false }))!])).stoopRead, false);
  // The register outranks a read "no stoop": its stoop stands, no stoopRead.
  const over = specView(resolveSpecs([register(true), fromStoopRead(read({ stoop: false }))!]));
  assert.deepEqual(over.stoop, {}); assert.equal(over.stoopRead, undefined);
});

test('strip: a record with reads stripped equals the record built without them (flag off is byte-identical)', () => {
  for (const [withRead, without] of [
    [[register(false), fromStoopRead(read())!], [register(false)]],
    [[register(true), fromStoopRead(read())!], [register(true)]],
    [[register(false), fromStoopRead(read({ stoop: false }))!], [register(false)]],
  ] as const) assert.equal(JSON.stringify(stripStoopRead(record([...withRead]))), JSON.stringify(record([...without])));
  // A read that was the pand's only source leaves no record.
  assert.equal(stripStoopRead(record([fromStoopRead(read())!])), null);
  // No read: the same object back.
  const plain = record([register(true)]);
  assert.equal(stripStoopRead(plain), plain);
});

test('decorate: the read draws only with the flag; a "no" read marks specNoStoop', () => {
  const view = specView(resolveSpecs([fromStoopRead(read())!]));
  resetStoops(false);
  assert.equal(houseSpecPatch(view, { id: `NL.IMBAG.Pand.${PAND}` }).specStoop, undefined);
  resetStoops(true);
  assert.deepEqual(houseSpecPatch(view, { id: `NL.IMBAG.Pand.${PAND}` }).specStoop, { flight: 'side-right', steps: 6, under: 'window', rail: 'iron', railStyle: 'plain' });
  assert.equal(houseSpecPatch(specView(resolveSpecs([fromStoopRead(read({ stoop: false }))!])), { id: `NL.IMBAG.Pand.${PAND}` }).specNoStoop, true);
  resetStoops(undefined);
});

test('landing-face window: a solid landing with the window in its street face; triangles per stoop', () => {
  const ctx = { doorLeftM: 2, doorWidthM: 1, sillM: 1.08, frontWidthM: 7 };
  const plan = planStoop({ flight: 'side-right', steps: 6, under: 'window', railStyle: 'plain' }, ctx).plan!;
  const got = landingFrontWindow(plan)!;
  assert.equal(got.plan.under, 'closed');
  assert.ok(got.plan.boxes.some(b => b.part === 'body' && b.y0 === 0 && b.y1 === plan.landing.top && b.x0 === plan.landing.x0 && b.x1 === plan.landing.x1));
  assert.ok(!got.plan.boxes.some(b => b.part === 'under'));
  assert.equal(got.window.z, plan.landing.depth);
  assert.ok(got.window.x1 - got.window.x0 > 0.3 && got.window.y1 > got.window.y0);
  assert.equal(landingFrontWindow({ ...plan, under: 'door' }), null);
  // Triangles on the streamed path (the window adds two boxes, 16 triangles).
  const tris = Object.fromEntries((['plain', 'bars', 'ornate'] as const).map(r => [r, streamStoopTris({ ...got.plan, railStyle: r })]));
  assert.ok(tris.plain < tris.bars && tris.bars <= tris.ornate, JSON.stringify(tris));
  assert.ok(tris.ornate + 16 <= 230, `an ornate side stoop with its window fits the building budget: ${tris.ornate + 16}`);
});

// Keizersgracht 640 (0363100012175658) as the generic wall has it: a 3.23 m ground storey, a 1.26 m painted door.
const wall640 = (over: Partial<ExtraContext> = {}): ExtraContext => ({
  id: 'NL.IMBAG.Pand.0363100012175658', style: 'canal', wallKey: 'w0', f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 5.57 }, base: 0, top: 14,
  layout: { bays: 2, bayWidthM: 2.785, groundM: 3.23, storeys: 4, storeyM: 3.1, doorBays: [0] }, wallHex: '#4a3a33', accentHex: '#ffffff', groundLevel: true, streetSide: true,
  stoop: { flight: 'side-right', steps: 8, rail: 'iron', railStyle: 'ornate' }, stoopReachM: 3.66, ...over,
});

test('round 2: the stoop meets its door (landing capped so the raised leaf fits; width door + margin; side depth)', () => {
  const c = wall640(), d = doorSpan(c)!;
  resetStoops(false);
  const off = genericStoopPlan(c)!.plan;
  resetStoops(true);
  const on = genericStoopPlan(c)!.plan;
  // Off: as before (the stated 8 steps to 0.42 x ground storey; no leaf fits above it).
  assert.ok(c.layout.groundM - RAISED_DOOR.headroomM - off.landing.top < RAISED_DOOR.minLeafM);
  // On: the landing tops out where a RAISED_DOOR.minLeafM leaf still fits under the first floor; a lower flight.
  assert.ok(Math.abs(c.layout.groundM - RAISED_DOOR.headroomM - on.landing.top - RAISED_DOOR.minLeafM) < 1e-9);
  assert.ok(on.steps < 8 && on.steps === Math.round(on.landing.top / 0.18), `${on.steps} steps`);
  assert.ok(Math.abs(on.landing.x1 - on.landing.x0 - (2 * d.hw + 2 * STOOP_MEETS_DOOR.sideMarginM)) < 1e-3);
  assert.equal(on.landing.depth, STOOP_MEETS_DOOR.sideDepthM);
  // A stated landing width still wins; a front flight keeps the 0.9 m front landing.
  const stated = genericStoopPlan(wall640({ stoop: { flight: 'side-right', landing: { width: 1.3, depth: 1.2 } } }))!.plan.landing;
  assert.ok(Math.abs(stated.x1 - stated.x0 - 1.3) < 1e-3 && stated.depth === 1.2, JSON.stringify(stated));
  assert.equal(genericStoopPlan(wall640({ stoop: {} }))!.plan.landing.depth, 0.9);
  // No room for a leaf at all (a low ground storey): no stoop, the painted door keeps its doorstep.
  assert.equal(genericStoopPlan(wall640({ layout: { ...c.layout, groundM: 2.4 } })), null);
  resetStoops(undefined);
});

test('round 2: with the flag a stoop changes no other part of the building (same dice, the stoop added after)', () => {
  const side = (k: string, x0: number): ExtraContext => ({ ...wall640({ stoop: undefined, stoopReachM: undefined }), wallKey: k, f: { x0, y0: 0, ux: 0, uy: 1, nx: 1, ny: 0, len: 9 }, streetSide: false, layout: { bays: 3, bayWidthM: 3, groundM: 3.23, storeys: 4, storeyM: 3.1, doorBays: [] } });
  const dress = (withStoop: boolean) => {
    const used: string[] = [], sink = new ExtraSink(EXTRA_BUDGET.building);
    extraUsage.record = (c, u) => { used.push(`${c.wallKey}:${u.filter(id => id !== 'stoop').join(',')}`); };
    try { buildingWallExtras([side('a', 0), withStoop ? wall640() : wall640({ stoop: undefined, stoopReachM: undefined }), side('b', 5.57)], sink); } finally { extraUsage.record = null; }
    return { used, tris: sink.tris };
  };
  resetStoops(true);
  const without = dress(false), withIt = dress(true);
  assert.deepEqual(withIt.used, without.used);
  // Every triangle drawn without the stoop is drawn alike, in the same order; the stoop and its raised door follow.
  assert.deepEqual(withIt.tris.slice(0, without.tris.length), without.tris);
  assert.ok(withIt.tris.length > without.tris.length && withIt.tris.slice(without.tris.length).some(t => t.hex === RAISED_DOOR_DESIGN.knob));
  resetStoops(undefined);
});

test('round 3: the raised door is the house\'s own door (accent leaf, panels, fanlight), the fanlight giving way first', () => {
  const c = wall640({ accentHex: '#8a2b22' });
  const draw = (groundM: number, landingM: number) => { const s = new ExtraSink(400); assert.ok(raisedDoorDesigned({ ...c, layout: { ...c.layout, groundM } }, s, c.base + landingM)); return s.tris; };
  const glass = (t: { hex: string }[]) => t.some(x => x.hex === RAISED_DOOR_DESIGN.glass);
  const roomy = draw(4.0, 0.9);
  assert.ok(roomy.some(t => t.hex === '#8a2b22'), 'the leaf takes the accent colour the painted leaf is tinted with');
  assert.ok(glass(roomy) && roomy.some(t => t.hex === RAISED_DOOR_DESIGN.bar), 'fanlight with bars');
  assert.ok(roomy.length <= RAISED_DOOR_DESIGN.tris, `${roomy.length} triangles`);
  // 1.8 m over the landing under a 2.0 m painted door: the fanlight shrinks and stays.
  assert.ok(glass(draw(3.0, 0.9)));
  // 1.8 m under a 2.4 m painted door: no room for 0.6 of the fanlight over 0.9 of the leaf; the leaf stays, alone.
  const tight = draw(3.6, 3.6 - RAISED_DOOR.headroomM - RAISED_DOOR.minLeafM);
  assert.ok(!glass(tight) && tight.some(t => t.hex === '#8a2b22'));
});

test('workers get the flag from the URL or the page global', () => {
  assert.equal(withWorkerFlags('w.js', '?stoops=1'), 'w.js?stoops=1');
  const g = globalThis as { __canalRecallStoops?: boolean };
  g.__canalRecallStoops = true;
  try { assert.equal(withWorkerFlags('w.js', ''), 'w.js?stoops=1'); } finally { delete g.__canalRecallStoops; }
});

test('reads-v1: every read validates; Keizersgracht 409 is a side-right flight over a landing-face window', () => {
  const file = JSON.parse(fs.readFileSync(new URL('../../scripts/kit-stoep/reads/reads-v1.json', import.meta.url), 'utf8')) as { reads: StoopRead[] };
  for (const r of file.reads) {
    const s = fromStoopRead(r);
    assert.ok(s, `${r.pandId} below the confidence floor`);
    validateSpec(s!);
    if (r.flight) assert.ok(STOOP_FLIGHTS.includes(r.flight), r.pandId);
  }
  const k409 = file.reads.find(r => r.pandId === PAND)!;
  assert.equal(k409.flight, 'side-right'); assert.equal(k409.under, 'window');
  // Keizersgracht 628-638 and Singel 298: doors at the pavement, read as no stoop.
  for (const id of ['0363100012176748', '0363100012175659', '0363100012177238']) assert.equal(file.reads.find(r => r.pandId === id)?.stoop, false, id);
});

// Round 5: the world-v1 path. Compiled cells carry no stoop reads; the overlay stamps the same patch withHouseSpec would.
import { stoopReadsOf, stoopWorldOverlay, withStoopRead } from './stoopWorldOverlay.ts';
import { stoopReadPatch } from './houseSpec/decorate.ts';
import zlib from 'node:zlib';

test('round 5: world overlay is unset with the flag off and stamps the read patch with it on', async () => {
  const read = { kind: 'stone', flight: 'side-left', steps: 5 } as const;
  const tile = { buildings: {
    'NL.IMBAG.Pand.1': { v: { stoopRead: read } },
    'NL.IMBAG.Pand.2': { v: { stoopRead: false } },
    'NL.IMBAG.Pand.3': { v: { bays: 3 } },
  } };
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(tile)));
  const urls: string[] = [];
  const fetcher = (async (url: string) => { urls.push(url); return new Response(gz); }) as unknown as typeof fetch;
  try {
    resetStoops(false);
    assert.equal(stoopWorldOverlay('/x', fetcher), undefined, 'off: no overlay, nothing fetched');
    assert.equal(urls.length, 0);
    resetStoops(true);
    const overlay = stoopWorldOverlay('/x/', fetcher)!;
    assert.equal(await overlay({ z: 16, x: 1, y: 2 }), undefined, 'only z14 house-spec tiles');
    const apply = (await overlay({ z: 14, x: 8414, y: 5384 }))!;
    assert.deepEqual(urls, ['/x/house-specs/14/8414/5384.json.gz']);
    await overlay({ z: 14, x: 8414, y: 5384 });
    assert.equal(urls.length, 1, 'one fetch per tile');
    const baked = { type: 'Feature', properties: { id: 'NL.IMBAG.Pand.1', houseSpec: { bays: 3 }, specNoStoop: true }, geometry: null };
    const got = apply(baked)!;
    assert.deepEqual(got.properties.specStoop, stoopReadPatch({ stoopRead: read } as never).specStoop);
    assert.equal(got.properties.specNoStoop, undefined, 'a read stoop replaces a compiled "no stoop"');
    assert.deepEqual(got.properties.houseSpec, { bays: 3, stoopRead: read });
    assert.equal(baked.properties.specNoStoop, true, 'the baked copy is not mutated');
    assert.equal(apply({ properties: { id: 'NL.IMBAG.Pand.2' } })!.properties.specNoStoop, true);
    assert.equal(apply({ properties: { id: 'NL.IMBAG.Pand.3' } }), undefined, 'no read: the baked object stands');
    assert.equal(stoopReadsOf(tile.buildings as never).size, 2);
    assert.equal(withStoopRead({ properties: { id: 'NL.IMBAG.Pand.9' } }, new Map()), undefined);
  } finally { resetStoops(); }
});

// Round 6: no rail floats, none crosses the leaf.
import { postedRails, STOOP_RAIL_MIN_M } from './stoopExtra.ts';
test('round 6: side flights keep the stair rail with a post at its top; front runs clear the leaf; every free end has a post', () => {
  const ctx = { doorLeftM: 2, doorWidthM: 1, sillM: 0.9, frontWidthM: 8 };
  for (const flight of ['side-left', 'side-right', 'front'] as const) for (const depth of [undefined, 1.0, 1.8]) {
    const got = planStoop({ present: true, flight, ...(depth ? { landing: { width: 1.5, depth } } : {}) } as never, ctx as never).plan;
    if (!got) continue;
    const plan = postedRails(got, 2, 3), posts = plan.rails.filter(r => r.kind === 'post') as { at: [number, number, number] }[];
    const near = (x: number, z: number) => posts.some(p => Math.hypot(p.at[0] - x, p.at[2] - z) < 0.06);
    for (const r of plan.rails) {
      if (r.kind === 'flight') assert.ok(near(r.foot1[0], r.foot1[2]), `${flight}: a post at the stair rail's top`);
      if (r.kind !== 'level') continue;
      const { along, a, c, at } = r.run;
      assert.ok(c - a > STOOP_RAIL_MIN_M);
      if (flight !== 'front') assert.equal(along, 'z', `${flight}: no level rail across the landing front`);
      if (along === 'x') assert.ok(c <= 2 + 1e-9 || a >= 3 - 1e-9, `${flight}: the front run clears the leaf`);
      for (const u of [a, c]) { const [x, z] = along === 'x' ? [u, at] : [at, u]; if (z > 0.05) assert.ok(near(x, z), `${flight}: a post at the level run's free end`); }
    }
    if (flight !== 'front') assert.ok(plan.rails.some(r => r.kind === 'flight'), 'the stair rail stays');
  }
  // A plain-railed plan with no rail stays as it was.
  const none = planStoop({ present: true, flight: 'front', rail: 'none' } as never, ctx as never).plan!;
  assert.equal(postedRails(none, 2, 3), none);
});
