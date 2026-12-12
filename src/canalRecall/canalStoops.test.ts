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
import { landingFrontWindow, streamStoopTris } from './stoopExtra.ts';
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
