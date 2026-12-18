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
