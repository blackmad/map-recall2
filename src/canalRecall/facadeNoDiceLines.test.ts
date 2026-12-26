import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExtraSink, EXTRA_BUDGET, WALL_COMPONENTS, buildingWallExtras, extraUsage, hash01, type ExtraContext } from './facadeExtras.js';

// Named regression, feedback cdf3ec11 (David's ride 2026-11-29, Sumatrakade on Java-eiland, 4.9325 52.3784): "lots of
// random lines in buildings - green, yellow, whats up". The 1990s-2000 brick blocks of the quay drew two dice facade
// extras: 'scaffolding' (tan 5 cm planks every 2 m over 2.5 m grey poles, p 0.025 on any style; the yellow lines over
// the ground storeys of pand 0363100012132289, picked in the own engine at the reported pose) and 'climbing-ivy'
// (4 cm green stalks to the first floor, p 0.05 on modern/postwar; the thin green vertical line). Nothing recorded either.
// Both are now never dice; a register can still state them.
const SUMATRAKADE = ['NL.IMBAG.Pand.0363100012132289', 'NL.IMBAG.Pand.0363100012111248', 'NL.IMBAG.Pand.0363100012066521', 'NL.IMBAG.Pand.0363100012100543'];
const LINES = ['scaffolding', 'climbing-ivy'];

const wall = (id: string, key: string, style: ExtraContext['style'], over: Partial<ExtraContext> = {}): ExtraContext => ({
  id, style, period: style, wallKey: key, f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 12 }, base: 0, top: 23.2,
  layout: { bays: 6, bayWidthM: 2, groundM: 3.2, storeys: 6, storeyM: 3.3, doorBays: [2] },
  wallHex: '#7a4a3c', accentHex: '#ffffff', groundLevel: true, streetSide: true, ...over,
});
const used = (contexts: ExtraContext[]): string[] => {
  const out: string[] = [], prev = extraUsage.record;
  try { extraUsage.record = (_c, u) => { out.push(...u); }; buildingWallExtras(contexts, new ExtraSink(EXTRA_BUDGET.building)); return out; }
  finally { extraUsage.record = prev; }
};

test('scaffolding and climbing ivy are never dice', () => {
  for (const id of LINES) assert.equal(WALL_COMPONENTS.find(c => c.id === id)?.p, 0, id);
});

test('Sumatrakade (feedback cdf3ec11): no random scaffolding or ivy on any wall of the quay blocks, nor on 2,000 others', () => {
  const ids = [...SUMATRAKADE, ...Array.from({ length: 500 }, (_, i) => `NL.IMBAG.Pand.sample${i}`)];
  const styles: ExtraContext['style'][] = ['modern', 'postwar', 'c19', 'canal'];
  let wouldHaveRolled = 0;
  for (const id of ids) {
    const contexts = styles.map((s, k) => wall(id, `${id}:w${k}`, s));
    // The old dice: what the fixture would have drawn at p 0.025 / 0.05.
    for (const c of contexts) if (hash01(`${c.id}:${c.wallKey}:scaffolding`) < 0.025 || (c.style !== 'canal' && c.style !== 'c19' && hash01(`${c.id}:${c.wallKey}:climbing-ivy`) < 0.05)) wouldHaveRolled++;
    for (const c of contexts) {
      const u = used([c]);
      for (const line of LINES) assert.ok(!u.includes(line), `${id} ${c.style}: ${line}`);
    }
  }
  assert.ok(wouldHaveRolled > 20, `the sample would have drawn the lines under the old dice (${wouldHaveRolled})`);
});

test('a register can still state scaffolding', () => {
  const u = used([wall(SUMATRAKADE[0], 'front', 'modern', { registerForce: ['scaffolding'] })]);
  assert.ok(u.includes('scaffolding'));
});

// Named regressions, lane faces-20261217 (feedback triage 2026-12-17, class "white box on the facade"): the post-war dice
// part 'satellite-dishes' drew three 0.6 m light squares 0.9 m off the wall at hashed spots, the "random white box"
// beside a window. Pands picked at each note's pose (scripts/feedback/pose-raycast.mjs) and their extras built as the near
// tier builds them (scripts/feedback/extras-of.ts): 35876a31 Haarlemmer Houttuinen, a4a48f0e Dam, c3ea920d Herenmarkt.
// 08920521 (Overtoom 161, a 2.5 m grey panel over the ground windows) was the dice 'garage-door', off since garageFit.
const WHITE_BOX = {
  '35876a31': ['NL.IMBAG.Pand.0363100012175051', 'NL.IMBAG.Pand.0363100012167811'],
  a4a48f0e: ['w747924620'],
  c3ea920d: ['NL.IMBAG.Pand.0363100012175206'],
};
const GREY_PANEL = { '08920521': ['NL.IMBAG.Pand.0363100012118761'] };

test('satellite dishes are never dice: no floating white squares on the reported post-war walls', () => {
  // main retired the part outright on 2026-12-17 (Pieter Calandlaan note); either way it must never be rolled.
  assert.ok((WALL_COMPONENTS.find(c => c.id === 'satellite-dishes')?.p ?? 0) === 0);
  for (const [note, ids] of Object.entries({ ...WHITE_BOX, ...GREY_PANEL })) for (const id of ids) {
    const contexts = [0, 1, 2].map(k => wall(id, `${id}:w${k}`, 'postwar'));
    const u = used(contexts);
    assert.ok(!u.includes('satellite-dishes'), `${note} ${id}: satellite-dishes`);
    assert.ok(!u.includes('garage-door'), `${note} ${id}: garage-door`);
  }
});

// Named regression, lane faces-20261217: note d3d4d950 (Buiten Oranjestraat, "ugly overlap"): the dice 'warehouse-shutters'
// stacked dark-red loading doors up the middle of pand 0363100012253730's canal front, over its upper windows
// (scripts/feedback/extras-of.ts --with=warehouse-shutters --near=4.88736,52.38242,60 found it alone). A warehouse states them.
test('warehouse shutters are never dice; a stated warehouse keeps them', () => {
  assert.equal(WALL_COMPONENTS.find(c => c.id === 'warehouse-shutters')?.p, 0);
  const id = 'NL.IMBAG.Pand.0363100012253730';
  const canal = (over: Partial<ExtraContext> = {}) => wall(id, `${id}:front`, 'canal', { top: 13, layout: { bays: 3, bayWidthM: 2, groundM: 3.2, storeys: 3, storeyM: 3, doorBays: [1] }, ...over });
  assert.ok(!used([canal()]).includes('warehouse-shutters'));
  assert.ok(used([canal({ registerForce: ['warehouse-shutters'] })]).includes('warehouse-shutters'));
});

// Named regression, note dbb22e75 (2026-12-18, Tweede Van der Helststraat, the delivery destination: "these boxes look kinda
// dumb against the fidelity of the buildings"): the dice 'geveltuin' put flat green cuboids with pink tops by the front door.
test('facade gardens are never dice; a stated one is still drawn', () => {
  assert.equal(WALL_COMPONENTS.find(c => c.id === 'geveltuin')?.p, 0);
  const id = 'NL.IMBAG.Pand.0363100012097311';
  const row = (over: Partial<ExtraContext> = {}) => wall(id, `${id}:front`, 'c19', { groundLevel: true, top: 13, layout: { bays: 3, bayWidthM: 2, groundM: 3.2, storeys: 3, storeyM: 3, doorBays: [1] }, ...over });
  assert.ok(!used([row()]).includes('geveltuin'));
  assert.ok(used([row({ registerForce: ['geveltuin'] })]).includes('geveltuin'));
});

// Named regression, feedback 8a237b91 / 3a27386d (David 2026-12-18, Hazenstraat 4.8803 52.3704, "why raised house?",
// "lots of raised houses"): the dice 'plinth' (a 0.5 m dark band) ran the whole wall in front of the doors, so every
// door's foot was hidden and the houses read as raised on a plinth. The band now stops at each door.
test('the plinth band leaves the doors their feet (Hazenstraat, feedback 8a237b91)', async () => {
  const { clearOfDoors } = await import('./facadeExtras.js');
  const c = wall('NL.IMBAG.Pand.hazenstraat', 'front', 'c19', { layout: { bays: 6, bayWidthM: 2, groundM: 3.2, storeys: 3, storeyM: 3, doorBays: [1, 4] } });
  const plinth = WALL_COMPONENTS.find(k => k.id === 'plinth')!;
  const boxes: Array<[number, number]> = [];
  plinth.build(c, { box: (_f: unknown, a0: number, a1: number) => { boxes.push([a0, a1]); } } as unknown as ExtraSink, 0);
  assert.ok(boxes.length >= 3, `the band is split around both doors (${boxes.length} pieces)`);
  const { doorSpans } = await import('./facadeOrnaments.js');
  const doors = doorSpans(c);
  assert.equal(doors.length, 2);
  for (const d of doors) for (const [a0, a1] of boxes) assert.ok(a1 <= d.x - d.hw || a0 >= d.x + d.hw, `band ${a0.toFixed(2)}–${a1.toFixed(2)} covers the door at ${d.x.toFixed(2)}`);
  assert.deepEqual(clearOfDoors({ ...c, layout: { ...c.layout, doorBays: [] } }, 0, 12), [[0, 12]]);
  // A shopfront wall keeps no plinth band, like the other plinths.
  const shop: Array<unknown> = [];
  plinth.build({ ...c, shopfront: true } as ExtraContext, { box: () => { shop.push(1); } } as unknown as ExtraSink, 0);
  assert.equal(shop.length, 0);
});

// Named regression, feedback 4f450835 (David 2026-12-18, Van Baerlestraat above Cecilia Beauty, pand 0363100012155335,
// "texture fighting here"): iron balconies and dice flower boxes both sat on the first-floor sills and flickered
// (scripts/feedback/extras-of.ts showed both on the street wall, slab z 3.86-4.08, box z 3.95-4.4).
test('no flower boxes in the iron balconies (Van Baerlestraat, feedback 4f450835)', () => {
  const row = (id: string, over: Partial<ExtraContext>) => wall(id, 'front', 'c19', { top: 13, layout: { bays: 3, bayWidthM: 2, groundM: 3.2, storeys: 3, storeyM: 3, doorBays: [1] }, ...over });
  let rolled = 0;
  for (let i = 0; i < 300; i++) {
    const id = `NL.IMBAG.Pand.vanbaerle${i}`;
    if (hash01(`${id}:front:flower-boxes`) < 0.25) rolled++;
    const u = used([row(id, { registerForce: ['iron-balconies'] })]);
    assert.ok(u.includes('iron-balconies'), id);
    assert.ok(!u.includes('flower-boxes'), `${id}: flower boxes under the balconies`);
  }
  assert.ok(rolled > 20, `the sample would have drawn flower boxes (${rolled})`);
  const stated = used([row('NL.IMBAG.Pand.vanbaerle0', { registerForce: ['iron-balconies', 'flower-boxes'] })]);
  assert.ok(stated.includes('flower-boxes'), 'a stated flower box still draws');
});

// Named regression, feedback 9d56fb6a (David 2026-12-18, Haarlemmerdijk 37 above Mr Nata, pand 0363100012253818,
// "balcony with no bottom?"): the 1905 shop house reads as postwar only from its grey wall prior, and the dice
// 'gallery-walkway' hung 1.5 m access decks on all four walls (scripts/feedback/extras-of.ts, slab z 3.76).
test('no access galleries on a shop building (Haarlemmerdijk, feedback 9d56fb6a)', () => {
  let rolled = 0;
  for (let i = 0; i < 300; i++) {
    const id = `NL.IMBAG.Pand.haarlemmerdijk${i}`;
    if (used([wall(id, 'front', 'postwar')]).includes('gallery-walkway')) rolled++;
    assert.ok(!used([wall(id, 'front', 'postwar', { shopfront: true })]).includes('gallery-walkway'), `${id}: gallery over a shop`);
    assert.ok(!used([wall(id, 'side', 'postwar', { shopPand: true })]).includes('gallery-walkway'), `${id}: gallery on a shop pand's quiet run`);
  }
  assert.ok(rolled > 10, `the sample would have drawn galleries without a shop (${rolled})`);
  assert.ok(used([wall('NL.IMBAG.Pand.haarlemmerdijk0', 'front', 'postwar', { shopfront: true, registerForce: ['gallery-walkway'] })]).includes('gallery-walkway'), 'a stated gallery still draws');
});

// Named regression, feedback 6494c6aa (David 2026-12-18, "why didn't we fix (systemically) the missing bottom of
// balconies?"): every box that projects 12 cm or more and starts 1.2 m or more over the wall's base gets an underside
// when the mesher sets the sink's base, whatever the component asked; low or flat parts and a set-aside base do not.
test('raised projecting parts get an underside (feedback 6494c6aa)', async () => {
  const f = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 6 };
  const down = (s: ExtraSink) => s.tris.filter(t => (t as unknown as { n: number[] }).n[2] < -0.5).length;
  const draw = (base: number | null, o1: number, z0: number) => { const s = new ExtraSink(400); s.undersideBase = base; s.box(f, 1, 3, 0, o1, z0, z0 + 0.2, '#ffffff'); return down(s); };
  assert.equal(draw(0, 1.1, 3.8), 2, 'a balcony slab at 3.8 m');
  assert.equal(draw(0, 0.05, 3.8), 0, 'a 5 cm band stays a plain box');
  assert.equal(draw(0, 1.1, 0.4), 0, 'a step at the foot needs none');
  assert.equal(draw(null, 1.1, 3.8), 0, 'no base set: only asked-for bottoms');
  const full = new ExtraSink(9); full.undersideBase = 0; assert.ok(full.box(f, 1, 3, 0, 1.1, 3.8, 4, '#ffffff'), 'a tight budget keeps the box without its bottom');
  assert.equal(down(full), 0);
});

// Named regression, feedback 85ec8220 (David 2026-12-18, Nassaukade in the Da Costabuurt, wall run ka8sne of 1902:
// "do all the buildings on this block really not line up consistently with the white stripes?"): each house rolled its
// own string courses and floor cornices and fitted them to its own storey pitch, and a full budget dropped them on some.
// A run member now rolls bands on the run, dresses them first, and draws them at the run's floor lines.
test('one terrace, one set of stripes (Nassaukade, feedback 85ec8220)', () => {
  const zs = (c: ExtraContext) => {
    const s = new ExtraSink(EXTRA_BUDGET.building); const out: number[] = [];
    const prev = extraUsage.built;
    try { extraUsage.built = (id, _g, tris) => { if (id === 'string-courses' || id === 'floor-cornices') out.push(...tris.map(t => +Math.min(t.p[0][2], t.p[1][2], t.p[2][2]).toFixed(2))); }; buildingWallExtras([c], s); }
    finally { extraUsage.built = prev; }
    return [...new Set(out)].sort((a, b) => a - b);
  };
  const bandRun = { seed: 'run:test-terrace', groundM: 3.4, storeyM: 3.07 };
  let drew = 0;
  for (let i = 0; i < 40; i++) {
    const a = wall(`NL.IMBAG.Pand.terraceA${i}`, 'front', 'c19', { top: 14.4, layout: { bays: 3, bayWidthM: 2, groundM: 3.3, storeys: 4, storeyM: 2.75, doorBays: [0] }, bandRun });
    const b = wall(`NL.IMBAG.Pand.terraceB${i}`, 'front', 'c19', { top: 17.6, layout: { bays: 3, bayWidthM: 2, groundM: 3.5, storeys: 4, storeyM: 3.5, doorBays: [0] }, bandRun });
    const za = zs(a), zb = zs(b);
    assert.equal(za.length > 0, zb.length > 0, `${i}: both members draw the run's bands or neither`);
    if (za.length) { drew++; assert.deepEqual(za.filter(z => z < 14), zb.filter(z => z < 14), `${i}: the stripes meet at the party wall`); }
  }
  assert.ok(drew > 0, 'the run rolled bands');
});

// Jan van Galenstraat, 2026-12-26: a house drawn from its description states its bands, its neighbours in the same run rolled their own
// and the stripes stopped at the party wall (check:band-steps, tile 8413/5384: 207 to 170).
test('a run with a described house rolls no bands beside it', () => {
  const at = (i: number, o: Partial<ExtraContext> = {}) => wall(`NL.IMBAG.Pand.stated${i}`, 'front', 'c19', { bandRun: { seed: `run:stated-${i}`, groundM: 3.4, storeyM: 3.07 }, ...o });
  const bands = (c: ExtraContext) => used([c]).filter(id => id === 'string-courses' || id === 'floor-cornices');
  let rolled = 0;
  for (let i = 0; i < 60; i++) { rolled += bands(at(i)).length; assert.deepEqual(bands(at(i, { runStated: true })), []); }
  assert.ok(rolled > 0, 'the same runs roll bands without one');
  assert.ok(bands(at(0, { runStated: true, registerForce: ['string-courses'] })).includes('string-courses'), 'a stated band still draws');
});

test('the rusticated plinth is never dice (Nassaukade, feedback db81c580)', () => {
  for (let i = 0; i < 300; i++) assert.ok(!used([wall(`NL.IMBAG.Pand.nassau${i}`, 'front', 'c19')]).includes('rusticated-plinth'));
  assert.ok(used([wall('NL.IMBAG.Pand.nassau0', 'front', 'c19', { registerForce: ['rusticated-plinth'] })]).includes('rusticated-plinth'), 'a stated plinth draws');
});
