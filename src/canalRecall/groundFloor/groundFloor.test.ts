// Lane ground-floor-20261116: the GroundFloor record, its merge, the photo-read schema, the extract flag and the inset
// renderer. `node --import tsx --test src/canalRecall/groundFloor/groundFloor.test.ts`
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { drawProblems, piersBetween, archRiseM, type GroundFloorDraw, type GroundFloorPart } from './types.js';
import { mergeGroundFloor, drawOf } from './merge.js';
import { readProblems, toGroundFloorPart, type GroundFloorRead } from './read.js';
import { fromDescriber, fromGroundFront, fromRegisterText, fromStorefrontSpec } from './sources.js';
import { groundFloorEnabled, groundFloorFor, groundFloorOf, setGroundFloors } from './extract.js';
import { groundHead, upperHead } from '../houseSpec/describer.js';
import { groundFloorFrontTris, groundFloorOpenings, retailFrontTris } from '../retailFront.js';
import { decorateShopfront, setShopTemplates } from '../shopfronts.js';

const READS = JSON.parse(fs.readFileSync('data/ground-floor/reads-pilot.json', 'utf8')) as { reads: GroundFloorRead[] };
const STING = '0363100012175382';

test('pilot reads: every readable read validates; at least 40 fronts', () => {
  assert.ok(READS.reads.length >= 40);
  for (const r of READS.reads) assert.deepEqual(readProblems(r), [], r.pandId);
  assert.ok(READS.reads.filter(r => r.readable).length >= 40);
});

test('describer: heads[0] is kept as the ground head; upperHead still ignores it', () => {
  assert.equal(groundHead(['round', 'flat', 'flat']), 'round');
  assert.equal(upperHead(['round', 'flat', 'flat']), 'flat');
  assert.equal(groundHead([]), 'not-visible');
});

test('merge: openings from the strongest source, piers follow them, other fields each from their best source', () => {
  const read = toGroundFloorPart(READS.reads.find(r => r.pandId === STING)!)!;
  const reg = fromRegisterText('Pand met hardstenen plint en natuurstenen onderpui', 'rce:1')!;
  const g = mergeGroundFloor(STING, [read, reg])!;
  assert.equal(g.openings.length, 1);
  assert.equal(g.openings[0].head, 'round');
  assert.equal(g.receipts.openings!.source, 'photo-read');
  // The read states a rusticated plinth, the register a stone band: the read outranks the register.
  assert.equal(g.plinth.kind, 'rusticated');
  assert.equal(g.receipts.plinth!.source, 'photo-read');
  assert.deepEqual(g.piers.map(p => p.rusticated), [true, true]);
  assert.deepEqual(drawProblems(drawOf(g)), []);
  // A hand spec outranks the read's openings.
  const hand: GroundFloorPart = { source: 'hand', confidence: 0.9, openings: [{ a0: 0.1, a1: 0.9, sillM: 0, headM: 3, head: 'flat', kind: 'shop' }] };
  const h = mergeGroundFloor(STING, [read, hand])!;
  assert.equal(h.receipts.openings!.source, 'hand');
  assert.equal(h.piers.length, 2);
  assert.equal(h.receipts.piers!.source, 'photo-read', 'piers material from the read when the hand spec states none');
  // Nothing with openings: no record (today's template).
  assert.equal(mergeGroundFloor(STING, [reg]), null);
  assert.equal(mergeGroundFloor(STING, []), null);
});

test('merge: a field the reader marked low counts at half its confidence', () => {
  const a: GroundFloorPart & { lowFields?: string[] } = { source: 'photo-read', confidence: 0.8, openings: [{ a0: 0, a1: 1, sillM: 0, headM: 3, head: 'flat', kind: 'shop' }], sign: { kind: 'none' }, lowFields: ['sign'] };
  const g = mergeGroundFloor('1', [a])!;
  assert.equal(g.receipts.sign!.confidence, 0.4);
  assert.equal(g.receipts.openings!.confidence, 0.8);
});

test('sources: storefront bays, recipe ground front, describer ground row, register text', () => {
  const sf = fromStorefrontSpec({ name: 'X', frame: '#222222', span: [0, 6], bays: 'P:0.4 W D:1.0 W P:0.4', windows: 'arched', heightM: 4 }, 6)!;
  assert.deepEqual(sf.openings!.map(o => o.kind), ['shop', 'door', 'shop']);
  assert.equal(sf.openings![0].head, 'round');
  assert.ok(Math.abs(sf.openings![0].a0 - 0.4 / 6) < 1e-9);
  const rg = fromGroundFront({ kind: 'arcade', bays: ['window', 'door', 'window'] }, 4.2)!;
  assert.deepEqual(rg.openings!.map(o => o.head), ['round', 'round', 'round']);
  const d = fromDescriber({ v: 1, pandId: STING, image: { ref: 'x', kind: 'crop' }, reader: 'r', readable: true, extent: 'single', storeys: 4, bays: 3, windows: '?' as never, heads: ['round', 'flat', 'flat', 'flat'], bands: '?' as never, windowSurround: '?' as never, sills: '?' as never, doorBay: '?' as never, doorIndex: 1, groundBays: 3, ground: 'shopfront', basement: '?' as never, crown: '?' as never, cornice: '?' as never, wallFamily: '?' as never, finish: '?' as never, gaps: [] })!;
  assert.deepEqual(d.openings!.map(o => [o.head, o.kind]), [['round', 'shop'], ['round', 'door'], ['round', 'shop']]);
  assert.equal(fromRegisterText('Eenvoudig pand'), null);
  assert.equal(fromRegisterText('onderbouw met rustica')!.plinth!.kind, 'rusticated');
});

test('piers: the wall left between openings', () => {
  assert.deepEqual(piersBetween([{ a0: 0.2, a1: 0.7, sillM: 0, headM: 3, head: 'flat', kind: 'shop' }], 'stone'), [{ a0: 0, a1: 0.2, material: 'stone' }, { a0: 0.7, a1: 1, material: 'stone' }]);
  assert.equal(archRiseM('round', 3), 1.5);
});

test('extract: off by default; stamps only a listed pand with a template, and only when installed', () => {
  assert.equal(groundFloorEnabled(null, null), false);
  assert.equal(groundFloorEnabled('?groundFloor=1', null), true);
  const gf = drawOf(mergeGroundFloor(STING, [toGroundFloorPart(READS.reads.find(r => r.pandId === STING)!)])!);
  const f = { type: 'Feature' as const, properties: { id: `NL.IMBAG.Pand.${STING}` } as Record<string, unknown>, geometry: null };
  setShopTemplates({ version: 1, templates: ['clothes'], buildings: { [`NL.IMBAG.Pand.${STING}`]: [0, 4.89, 52.37] } });
  try {
    const before = decorateShopfront(f);
    assert.equal(before.properties.groundFloor, undefined, 'no extract: nothing stamped');
    setGroundFloors({ version: 1, buildings: { [STING]: gf } });
    assert.deepEqual(groundFloorFor(`NL.IMBAG.Pand.${STING}`), gf);
    const after = decorateShopfront(f);
    assert.deepEqual(groundFloorOf(after.properties.groundFloor), gf);
    const { groundFloor: _g, ...rest } = after.properties;
    assert.deepEqual(rest, before.properties, 'the stamp adds only groundFloor');
  } finally { setGroundFloors(null); setShopTemplates(null); }
});

const E = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
const along = (p: number[]) => p[0], out = (p: number[]) => -p[1];
const STING_GF = (): GroundFloorDraw => drawOf(mergeGroundFloor(STING, [toGroundFloorPart(READS.reads.find(r => r.pandId === STING)!)])!);

test('renderer: The Sting draws its arch, rusticated piers and a board in the opening, no fascia band', () => {
  const gf = STING_GF(), s0 = 0, s1 = 5.9, top = 5.6;
  const tris = groundFloorFrontTris({ template: 'clothes', seed: 'sting', word: 'The Sting' }, gf, E, s0, s1, 0, top);
  assert.ok(tris.length > 40);
  const [o] = groundFloorOpenings(gf, s0, s1, 0, top);
  assert.equal(o.head, 'round');
  assert.ok(o.crown - o.spring > 1, 'a semicircular head');
  // Everything stays within the front and under the storey top, and nothing stands more than a blade's reach out.
  for (const t of tris) for (const p of t.p) {
    assert.ok(along(p) >= s0 - 0.05 && along(p) <= s1 + 0.05, `along ${along(p)}`);
    assert.ok(p[2] >= -1e-6 && p[2] <= top + 0.45, `z ${p[2]}`);
    assert.ok(out(p) <= 1.2, `out ${out(p)}`);
  }
  // Glass inside the opening never rises above the arch: every set-back point lies under the arch line.
  const r = (o.a1 - o.a0) / 2, mid = (o.a0 + o.a1) / 2;
  for (const t of tris) for (const p of t.p) if (out(p) < -0.05 && along(p) > o.a0 + 0.01 && along(p) < o.a1 - 0.01) {
    const u = (along(p) - mid) / r, arch = o.spring + (o.crown - o.spring) * Math.sqrt(Math.max(0, 1 - u * u));
    assert.ok(p[2] <= arch + 0.06, `glass at ${along(p).toFixed(2)},${p[2].toFixed(2)} above the arch ${arch.toFixed(2)}`);
  }
});

test('renderer: cost per front stays near the retailGround budget (140 tris on 6 m without props)', () => {
  for (const r of READS.reads.filter(x => x.readable)) {
    const g = mergeGroundFloor(r.pandId, [toGroundFloorPart(r)]);
    assert.ok(g, r.pandId);
    const tris = groundFloorFrontTris({ template: 'clothes', seed: r.pandId, word: 'Shop' }, drawOf(g), E, 0, 6, 0, Math.min(5.6, g.groundTopM ?? 4));
    assert.ok(tris.length <= 420, `${r.pandId}: ${tris.length}`);
  }
});

test('renderer: no record leaves the template front byte-identical', () => {
  const golden = JSON.parse(fs.readFileSync(new URL('./fixtures/template-golden.json', import.meta.url), 'utf8')) as Record<string, string>;
  const hash = (v: unknown) => { let h = 2166136261; const s = JSON.stringify(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); };
  // The golden was written from origin/main's retailFront.ts (base 92446e4c7; bestseller, bike and souvenir re-taken at the 2026-11-19 merge, where main moved them) for every template; the fillPanes
  // extraction and the inset mode must not move a byte of it.
  // bike re-taken 2026-12-25: one or two bikes outside, on rounder wheels (shopProps/layout.ts); only bike moved.
  // kruidvat and books re-taken 2026-12-25 (PR 765, retailFront.ts): Kruidvat has its own sliding doors in the middle, and the
  // book table outside stands beside the door instead of before it (standsClearOf); only those two moved.
  // All but one template re-taken 2026-12-26: every shop door is drawn to be told from the panes beside it (PR 830, doorUnit). Compared
  // with the front before it, no triangle outside the door's own opening moved.
  // febo re-taken 2026-12-11 (a44fd07810, David's ruling): the FEBO template itself moved from the yellow board to red
  // letters on a white board (retailTemplates.ts LOOKS_N, BRAND_RULINGS); only febo moved.
  // Lane shop-interiors-20261211: the golden is the template path; the Storefronts 2.0 props (`?shop3dInteriors`,
  // default on) are budgeted in retailGround.test.ts, so the golden is taken with them off.
  // signFlush, noEmptyBoard and propGround (default on since 12-12, shopFixFlags.ts) are pinned by their own tests, so
  // the golden is taken with them off too.
  // frontCoplanar (default on since 12-12, shopProps/flags.ts, feedback dbe03a9d) moves the later of each coplanar pair
  // 4 mm out on brownBar, bike, greengrocer, florist and hairdresser; pinned by the dbe03a9d test below, so off here.
  // frontTone (lane storefront-20261217, default on, frontTone.ts) tints the frame per pand; pinned in frontFit.test.ts, so off here.
  // Chain fronts (retailChainFront.ts, `?chainFronts=0`, 2026-12-17) redraw chain templates such as ah from photos;
  // pinned by retailChainFront.test.ts, so off here.
  const g = globalThis as { __canalRecallChainFronts?: boolean; __canalRecallShop3dInteriors?: boolean; __canalRecallSignFlush?: boolean; __canalRecallNoEmptyBoard?: boolean; __canalRecallPropGround?: boolean; __canalRecallFrontCoplanar?: boolean; __canalRecallFrontTone?: boolean };
  // tradeSchemes (2026-12-22, several fronts to a trade) is pinned by tradeSchemes.test.ts.
  const schemes = globalThis as { __canalRecallTradeSchemes?: boolean }; schemes.__canalRecallTradeSchemes = false;
  g.__canalRecallChainFronts = false; g.__canalRecallShop3dInteriors = false; g.__canalRecallSignFlush = false; g.__canalRecallNoEmptyBoard = false; g.__canalRecallPropGround = false; g.__canalRecallFrontCoplanar = false; g.__canalRecallFrontTone = false;
  try {
    // florist re-taken 2026-12-18: the bike-through-glass fix (shopProps recipes-3/layout, live-retail lane) on top of main's re-take.
    // Re-taken 2026-12-17 after the 2026-12-14 storefront overhaul (2b1e46584 and its lanes) moved every template; on main
    // since then, CI red until this re-take. WRITE_GOLDEN=1 rewrites the fixture.
    // brownBar, restaurant and pancake re-taken 2026-12-22: their menu case is a paper card in a wooden frame (David on Mamas & Tapas).
    // greengrocer and florist re-taken 2026-12-25: the two with an awning, which now leaves 2.2 m clear (awningFit.ts).
    const take = (t: string) => hash(retailFrontTris({ template: t as never, seed: 's' + t, word: 'Shop Name' }, E, 0, 6, 0, 3.4));
    if (process.env.WRITE_GOLDEN === '1') fs.writeFileSync(new URL('./fixtures/template-golden.json', import.meta.url), `${JSON.stringify(Object.fromEntries(Object.keys(golden).map(t => [t, take(t)])), null, 2)}\n`);
    else for (const [t, h] of Object.entries(golden)) assert.equal(take(t), h, t);
  } finally { delete schemes.__canalRecallTradeSchemes; delete g.__canalRecallChainFronts; delete g.__canalRecallShop3dInteriors; delete g.__canalRecallSignFlush; delete g.__canalRecallNoEmptyBoard; delete g.__canalRecallPropGround; delete g.__canalRecallFrontCoplanar; delete g.__canalRecallFrontTone; }
});

// Named regression dbe03a9d (David 12-11, Kinkerstraat by INDIANAWEG, "texture fighting"): with frontCoplanar on (the
// default) no template front lays two colours in one plane; off, the five templates that had such pairs still do.
test('dbe03a9d: frontCoplanar leaves no template front with coplanar faces of different colours', async () => {
  const { RETAIL_TEMPLATES } = await import('../retailTemplates.js');
  const { coplanarPairs } = await import('../shopProps/coplanar.js');
  const g = globalThis as { __canalRecallFrontCoplanar?: boolean };
  const pairs = () => Object.fromEntries(RETAIL_TEMPLATES.map(t => [t, coplanarPairs(retailFrontTris({ template: t, seed: 's' + t, word: 'Shop Name' }, E, 0, 6, 0, 3.4)).length]).filter(([, n]) => n));
  try {
    delete g.__canalRecallFrontCoplanar;
    if (process.env.FRONT_COPLANAR !== '0') assert.deepEqual(pairs(), {});
    g.__canalRecallFrontCoplanar = false;
    // Since the 2026-12-14 storefront overhaul (2b1e46584, opaque backing) most templates have such pairs with it off; the pin
    // stays live as long as the five of the report still do.
    const off = Object.keys(pairs());
    for (const t of ['bike', 'brownBar', 'florist', 'greengrocer', 'hairdresser']) assert.ok(off.includes(t), t);
  } finally { delete g.__canalRecallFrontCoplanar; }
});

test('fix round: dark by default; a painted pui or fascia colour stands only on a confident read; neutral fill', async () => {
  const { GF_DARK } = await import('../retailFront.js');
  const { GF_HEX_CONF } = await import('./read.js');
  const base: GroundFloorRead = { v: 1, pandId: '0363100000000001', image: { ref: 'r' }, reader: 't', prompt: 'gf-read-v1', readable: true, conf: 0.6, extent: 'single',
    openings: [{ a0: 0.05, a1: 0.95, sillM: 0, headM: 3, head: 'flat', kind: 'shop' }], groundFinish: { material: 'painted-pui', hex: '#f4f0e8' }, fascia: { kind: 'band', hex: '#e9479a' }, sign: { kind: 'fascia' } } as GroundFloorRead;
  const low = toGroundFloorPart(base)!, sure = toGroundFloorPart({ ...base, conf: GF_HEX_CONF })!, marked = toGroundFloorPart({ ...base, conf: 0.9, low: ['fascia'] })!;
  assert.equal(low.groundFinish!.hex, undefined); assert.equal(low.fascia!.hex, undefined);
  assert.equal(sure.groundFinish!.hex, '#f4f0e8'); assert.equal(sure.fascia!.hex, '#e9479a');
  assert.equal(marked.fascia!.hex, undefined); assert.equal(marked.groundFinish!.hex, '#f4f0e8');
  // A non-chain template with no stated colours draws a dark board; neutral drops the template's awning.
  const gf = drawOf(mergeGroundFloor('0363100000000001', [low])!);
  const hexes = new Set(groundFloorFrontTris({ template: 'bakery', seed: 'b', word: 'Bakker' }, gf, E, 0, 6, 0, 3.6).map(t => t.hex));
  assert.ok(hexes.has(GF_DARK));
  const neutral = groundFloorFrontTris({ template: 'telecom', seed: 'n', word: 'KPN', neutral: true }, gf, E, 0, 6, 0, 3.6);
  assert.ok(neutral.length > 20 && neutral.every(t => !t.lit));
});

test('fix round: an arch fanlight faces the street (no back-facing quadrants)', () => {
  const tris = groundFloorFrontTris({ template: 'clothes', seed: 'sting', word: 'The Sting' }, STING_GF(), E, 0, 5.9, 0, 5.6);
  // Every face drawn in the opening's plane with a street-facing normal winds so its geometric normal faces the street.
  for (const t of tris) {
    if (Math.abs(t.n[1] - (-1)) > 1e-6 && Math.abs(t.n[1] - 1) > 1e-6) continue;
    const [a, b, c] = t.p, ux = b[0] - a[0], uz = b[2] - a[2], vx = c[0] - a[0], vz = c[2] - a[2];
    const cross = uz * vx - ux * vz; // y component of (b-a) x (c-a)
    if (Math.abs(cross) < 1e-9) continue;
    assert.ok(Math.sign(cross) === Math.sign(t.n[1]), `winding vs normal at ${JSON.stringify(t.p)}`);
  }
});

test('fix round 2: the sign keeps its band over the openings; with no room it goes up as a board in the opening', async () => {
  const { groundFloorSignBand, GF_MIN_HEAD_M } = await import('../retailFront.js');
  // Burger King, Reguliersbreestraat (0363100012179469): a 0.8 m dark fascia over 3 m heads, on the mesher's 3.2 m storey.
  const bk = drawOf(mergeGroundFloor('0363100012179469', [toGroundFloorPart(READS.reads.find(r => r.pandId === '0363100012179469')!)])!);
  const board = bk.fascia.hex!, band = groundFloorSignBand(bk);
  assert.ok(band > 0.8 && band < 1.0);
  for (const top of [3.2, 4.0]) {
    const ops = groundFloorOpenings(bk, 0, 10, 0, top), crown = Math.max(...ops.map(o => o.crown));
    assert.ok(crown <= top - band + 1e-6 || crown <= GF_MIN_HEAD_M + 1e-6, `top ${top}: crown ${crown}`);
    const tris = groundFloorFrontTris({ template: 'fastFood', seed: 'bk', chain: { fascia: '#f4efe6', letters: '#d2232a', word: 'BURGER KING' }, letters: 0 }, bk, E, 0, 10, 0, top);
    const fascia = tris.filter(t => t.hex === board && t.p.every(p => p[2] >= crown - 1e-6));
    assert.ok(fascia.length >= 2, `top ${top}: a fascia over the heads`);
  }
  // A storey too low for heads at GF_MIN_HEAD_M plus the band: the board goes into the widest shop opening.
  const tris = groundFloorFrontTris({ template: 'fastFood', seed: 'bk', chain: { fascia: '#f4efe6', letters: '#d2232a', word: 'BURGER KING' }, letters: 0 }, bk, E, 0, 10, 0, 2.5);
  const ops = groundFloorOpenings(bk, 0, 10, 0, 2.5), widest = ops.filter(o => o.kind === 'shop').sort((p, q) => (q.a1 - q.a0) - (p.a1 - p.a0))[0];
  const inside = tris.filter(t => t.hex === board && t.p.every(p => p[0] >= widest.a0 - 1e-6 && p[0] <= widest.a1 + 1e-6 && p[2] <= widest.spring + 1e-6 && p[2] >= widest.spring - 0.7));
  assert.ok(inside.length >= 2, 'a board in the opening');
  // No sign read stays bare: no board in the opening.
  const bare = { ...bk, sign: { kind: 'none' as const } };
  const inOpening = (ts: ReturnType<typeof groundFloorFrontTris>) => ts.filter(t => t.hex === board && t.p.every(p => p[0] >= widest.a0 - 1e-6 && p[0] <= widest.a1 + 1e-6 && p[2] <= widest.spring + 1e-6 && p[2] >= widest.spring - 0.7));
  assert.equal(inOpening(groundFloorFrontTris({ template: 'fastFood', seed: 'bk', chain: { fascia: '#f4efe6', letters: '#d2232a', word: 'BURGER KING' }, letters: 0 }, bare, E, 0, 10, 0, 2.5)).length, 0);
});

test('fix round 2: a record goes on the wall of its read span, not a nearer chamfer (Stach, Kerkstraat 0363100012177098)', async () => {
  const { buildChunk } = await import('../threeBuildingMesh.js');
  const gf = drawOf(mergeGroundFloor('0363100012177098', [toGroundFloorPart(READS.reads.find(r => r.pandId === '0363100012177098')!)])!);
  assert.equal(gf.spanM, 7.6);
  // A 7.6 m front on y = 0 and a 2.9 m corner chamfer; the shop's point stands 0.4 m from the chamfer, 0.95 m from the front.
  const origin = { lng: 4.85, lat: 52.37 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
  const pt = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];
  const base = { id: 't', polygons: [[[pt(0, 0), pt(0, 8), pt(9.65, 8), pt(9.65, 2.05), pt(7.6, 0), pt(0, 0)]]], heightM: 12, minHeightM: 0, style: 'school', wallHex: '#876953', lid: { hex: '#876953', flatLayer: 0 } } as unknown as Parameters<typeof buildChunk>[0][number];
  const streets = Float32Array.from([-20, -3, 30, -3, 12, -20, 12, 30]);
  const keys = (c: ReturnType<typeof buildChunk>) => { const s = new Set<string>(); for (let i = 0; i < c.positions.length; i += 3) s.add([0, 1, 2].map(k => c.positions[i + k].toFixed(3)).join(',')); return s; };
  const none = keys(buildChunk([base], origin, 'walls', streets));
  const added = (g?: GroundFloorDraw) => [...keys(buildChunk([{ ...base, retailFront: { template: 'clothes', at: pt(7.9, 0.9), word: 'X', ...(g ? { groundFloor: g } : {}) } }], origin, 'walls', streets))].filter(k => !none.has(k)).map(k => k.split(',').map(Number));
  const meanX = (ps: number[][]) => ps.reduce((s, p) => s + p[0], 0) / ps.length;
  // The template (no record) keeps today's nearest-wall rule: on the chamfer; the record's front stands on the 7.6 m wall.
  assert.ok(meanX(added()) > 7.6, 'template on the chamfer (unchanged)');
  const gfPts = added(gf);
  // paneGlass (frontFit lane): the walls tier backs the glass with a dark panel at the room's depth, inside the plot.
  const onFront = gfPts.filter(p => p[1] <= 0.35), backing = gfPts.filter(p => p[1] > 0.35);
  assert.ok(backing.every(p => p[1] >= 1 && p[1] < 8 && p[0] >= 0 && p[0] <= 7.65), 'the glass backing stands inside, behind the 7.6 m front');
  assert.ok(meanX(onFront) < 6 && onFront.every(p => p[0] <= 7.65), 'record on the front');
});
