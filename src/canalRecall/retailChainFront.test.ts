// Lane retail-bays-e: per-chain shopfronts (retailChainFront.ts) and the rule that nothing inside a shop pokes through
// its glass and nothing on the pavement pokes into its pui (David: Het Zwarte Fietsenplan's wheel-only bike through the
// front glass).
//   node --import tsx --test src/canalRecall/retailChainFront.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHAIN_FRONTS, CHAIN_GLASS_Z, chainFrontKey, chainFrontStyle, chainPuiParts } from './retailChainFront.js';
import { effectiveChainLook } from './retailChainLook.js';
import { RETAIL_CHAINS } from './retailChains.js';
import { CHAIN_TEMPLATES, RETAIL_TEMPLATES, type RetailTemplate } from './retailTemplates.js';
import { FRONT, ROOM_GLASS, doorHead, retailDoor, retailFrontTris, retailGlassSpan, retailWindowBays, standsClearOf } from './retailFront.js';
import { archetypeFor, interiorTris } from './shopProps/archetypes/index.js';
import { SHOP_PROPS, outsideProps } from './shopProps/layout.js';

const HEX = /^#[0-9a-f]{6}$/i;
/** The chains the gallery counts most buildings for (2026-12-17: AH 131 ... Bagels & Beans 15), plus the two David named. */
const TOP = ['ah', 'kruidvat', 'etos', 'jumbo', 'febo', 'gallgall', 'mcdonalds', 'dirk', 'hema', 'stach', 'primera', 'bagels-and-beans', 'het-zwarte-fietsenplan'];

test('every top chain has its own front, read off at least two of its panoramas, with valid colours', () => {
  for (const k of TOP) assert.ok(CHAIN_FRONTS[k], `${k}: no chain front`);
  for (const [k, s] of Object.entries(CHAIN_FRONTS)) {
    assert.ok(RETAIL_CHAINS[k] || (CHAIN_TEMPLATES as readonly string[]).includes(k), `${k}: not a chain`);
    assert.ok(s.source.panos.length >= 2 && s.source.pands.length >= 2, `${k}: ${s.source.panos.length} panoramas`);
    for (const h of [s.frame.hex, s.cladPiers, s.fascia.bandHex, s.glazing.riserHex, s.door.hex, ...s.vinyl.flatMap(v => [v.hex, v.ink])]) if (h !== undefined) assert.match(h, HEX, k);
    for (const v of s.vinyl) for (const p of v.panes) assert.ok(p < s.glazing.panes, `${k}: vinyl on pane ${p} of ${s.glazing.panes}`);
    assert.ok(s.notes.length > 40, k);
  }
});

test('the pui sits in the pier opening: board flush with the wall, no gap under it, nothing proud of the piers', () => {
  for (const [k, s] of Object.entries(CHAIN_FRONTS)) for (const span of [2.4, 3.8, 5.4, 8]) {
    const L = chainPuiParts(s, span), eps = 1e-9;
    for (const p of L.parts) {
      const lim = p.kind === 'cladding' ? span / 2 : L.hw;
      assert.ok(p.x0 >= -lim - eps && p.x1 <= lim + eps, `${k} ${span}: ${p.kind} x ${p.x0.toFixed(2)}..${p.x1.toFixed(2)} outside ${lim}`);
      assert.ok(p.y0 >= -eps && p.y1 <= L.top + eps, `${k} ${span}: ${p.kind} above the opening`);
      // Proud of the wall face only a cladding skin, a sign's face or letters on the wall, all within 3 cm.
      assert.ok(p.z1 <= (p.kind === 'cladding' || p.kind === 'sign' ? 0.03 : 0) + eps, `${k} ${span}: ${p.kind} stands ${p.z1} out`);
    }
    const fascia = L.parts.find(p => p.kind === 'fascia');
    if (s.fascia.mount === 'flush') {
      assert.ok(fascia && Math.abs(fascia.z1) < eps && Math.abs(fascia.x0 + L.hw) < eps && Math.abs(fascia.x1 - L.hw) < eps && Math.abs(fascia.y1 - L.top) < eps, `${k}: the board fills the opening's head, flush`);
      // The head bar meets the board's underside.
      assert.ok(L.parts.some(p => p.kind === 'frame' && Math.abs(p.y1 - fascia!.y0) < eps && p.x1 - p.x0 > L.hw), `${k}: a gap under the board`);
    } else assert.equal(fascia, undefined, k);
    for (const p of L.parts.filter(q => q.kind === 'glass')) assert.ok(Math.abs(p.z1 - CHAIN_GLASS_Z) < eps, `${k}: glass off its plane`);
    for (const p of L.parts.filter(q => q.kind === 'vinyl')) assert.ok(Math.abs(p.z0 - CHAIN_GLASS_Z) < eps && p.y0 >= L.sill && p.y1 <= L.head, `${k}: vinyl off the glass`);
    assert.equal(L.panes.length, s.glazing.panes, `${k} ${span}: panes`);
    assert.ok(L.door[0] >= -L.hw - eps && L.door[1] <= L.hw + eps && L.door[1] - L.door[0] >= 0.8 - eps, `${k}: door`);
  }
});

test('the gallery reads the front through the chain look; chainFronts off leaves the look as before', () => {
  for (const k of TOP) {
    const l = effectiveChainLook(k, { real: true })!;
    assert.ok(l.front, `${k}: no front on the look`);
    assert.equal(l.front!.parts(5.4).parts.find(p => p.kind === 'fascia')?.hex ?? l.board, l.board, `${k}: the board keeps the look's board colour`);
  }
  assert.equal(chainFrontStyle('gallgall', false), undefined);
  assert.equal(effectiveChainLook('kinki', { real: true })?.front, undefined);
});

test('game keys: a chain template, a chain row by its word or brand; never a generic shop', () => {
  assert.equal(chainFrontKey({ template: 'gallgall' }), 'gallgall');
  assert.equal(chainFrontKey({ template: 'bike', chain: { fascia: '#fff', letters: '#000', word: RETAIL_CHAINS['het-zwarte-fietsenplan'].word } } as never), 'het-zwarte-fietsenplan');
  assert.equal(chainFrontKey({ template: 'tobacco', brand: 'primera' }), 'primera');
  assert.equal(chainFrontKey({ template: 'bike' }), undefined);
  assert.equal(chainFrontKey({ template: 'tobacco', chain: { word: 'Cigo' } }), undefined);
});

/** Every archetype a template or a chain reaches. */
function archetypes(): Array<[string, string]> {
  const s = new Map<string, string>();
  for (const t of RETAIL_TEMPLATES) s.set(archetypeFor(t, ''), '');
  for (const [k, c] of Object.entries(RETAIL_CHAINS)) s.set(archetypeFor(c.template, k), k);
  return [...s.entries()];
}

test('no interior triangle stands in front of the glass, for every template and chain archetype', () => {
  // The record's frame: z toward the street; the game's room glass stands at ROOM_GLASS.o, the gallery's at CHAIN_GLASS_Z
  // with the room set 3 cm back. Every face counts (all: true), at three front widths and two riser heights.
  const limit = ROOM_GLASS.o - 0.005, bad: string[] = [];
  for (const [a, id] of archetypes()) for (let v = 0; v < 4; v++) for (const hw of [0.96, 1.66, 2.46]) for (const z0 of [0.06, 0.48]) {
    let front = -Infinity;
    for (const t of interiorTris(a, hw, z0, 2.62, id ? { id, name: id, kind: 'chain' } : null, v, { all: true })) for (const p of t.p) front = Math.max(front, p[1]);
    if (front > limit) bad.push(`${a}${id ? `(${id})` : ''} v${v} hw${hw}: ${front.toFixed(3)}`);
  }
  assert.deepEqual(bad, []);
});

test('in the game every room triangle stays behind the room glass (chain fronts and templates, rooms on)', () => {
  const g = globalThis as Record<string, unknown>;
  g.__canalRecallShop3dInteriors = true;
  try {
    const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 }, bad: string[] = [];
    const rows: Array<{ template: RetailTemplate; chain?: { fascia: string; letters: string; word: string } }> = RETAIL_TEMPLATES.map(t => ({ template: t }));
    for (const k of Object.keys(CHAIN_FRONTS)) { const c = RETAIL_CHAINS[k]; if (c) rows.push({ template: c.template, chain: { fascia: c.fascia, letters: c.letters, word: c.word } }); }
    for (const r of rows) {
      const input = { ...r, seed: `room-${r.template}`, word: 'WINKEL' };
      const bays = retailWindowBays(input, 0, 7);
      const tris = retailFrontTris({ ...input, rooms: bays.map((_, i) => i) }, e, 0, 7, 0, 3.6);
      // The shell's walls, floor and ceiling meet the wall line at the opening's edges, behind the posts, riser and head;
      // what shows through the glass is a room triangle with a vertex inside a bay, over the riser and under the head.
      let front = -Infinity;
      const inBay = (p: number[]) => bays.some(([c0, c1]) => p[0] > c0 + 0.03 && p[0] < c1 - 0.03) && p[2] > 0.6 && p[2] < 2.3;
      for (const t of tris) if (t.tag === 'room' && t.p.some(inBay)) for (const p of t.p) front = Math.max(front, p[1]);
      if (front > ROOM_GLASS.o + 1e-6) bad.push(`${r.chain?.word ?? r.template}: ${front.toFixed(3)}`);
    }
    assert.deepEqual(bad, []);
  } finally { delete g.__canalRecallShop3dInteriors; }
});

test('pavement props stand clear of the pui: out past its posts and sill, for every template and seed', () => {
  const bad: string[] = [];
  for (const [t, spec] of Object.entries(SHOP_PROPS)) {
    if (!spec?.outside) continue;
    for (let s = 0; s < 16; s++) for (const d of [Infinity, 3, 1.2]) {
      let near = Infinity;
      for (const tri of outsideProps(spec, [[0.1, 5.9]], `seed${s}`, d)) for (const p of tri.p) near = Math.min(near, p[1]);
      if (near < FRONT.frameOutM + 0.01) bad.push(`${t} seed${s} pavement ${d}: ${near.toFixed(3)} m out`);
    }
  }
  assert.deepEqual(bad, []);
});

test('a chain front in the game: its frame, a board flush with the posts, its riser; generic fronts unchanged', () => {
  const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 }, g = globalThis as Record<string, unknown>;
  const gg = retailFrontTris({ template: 'gallgall', seed: 'g' }, e, 0, 6, 0, 3.6);
  assert.ok(gg.some(t => t.hex === CHAIN_FRONTS.gallgall.frame.hex), 'Gall & Gall black frame');
  // Nothing of the board's head stands further out than the posts (a sign's letters 3 cm on it aside).
  const top = 3.6 - FRONT.fasciaGapM;
  assert.ok(!gg.some(t => t.p.every(p => p[2] >= top - 1e-6 && p[2] <= top + FRONT.capM + 1e-6) && t.p.some(p => p[1] > FRONT.frameOutM + 1e-6)), 'a cap out of the pier line');
  const kv = retailFrontTris({ template: 'kruidvat', seed: 'k' }, e, 0, 6, 0, 3.6);
  assert.ok(gg.some(t => t.hex === CHAIN_FRONTS.gallgall.vinyl[0].hex), 'Gall & Gall posters on the glass');
  assert.ok(!CHAIN_FRONTS.kruidvat.vinyl[0].words && !kv.some(t => t.hex === CHAIN_FRONTS.kruidvat.vinyl[0].hex), 'no blank sheet on the glass (note 650f2ad0)');
  g.__canalRecallChainFronts = false;
  try {
    const off = retailFrontTris({ template: 'gallgall', seed: 'g' }, e, 0, 6, 0, 3.6);
    assert.ok(!off.some(t => t.hex === CHAIN_FRONTS.gallgall.frame.hex), 'chainFronts off: the template frame');
    for (const t of ['bakery', 'bike', 'cafe', 'tobacco', 'florist'] as RetailTemplate[]) {
      const a = JSON.stringify(retailFrontTris({ template: t, seed: 's', word: 'WINKEL' }, e, 0, 6, 0, 3.6));
      g.__canalRecallChainFronts = true;
      const b = JSON.stringify(retailFrontTris({ template: t, seed: 's', word: 'WINKEL' }, e, 0, 6, 0, 3.6));
      g.__canalRecallChainFronts = false;
      assert.equal(a, b, `${t}: a generic front changed`);
    }
  } finally { delete g.__canalRecallChainFronts; }
});

test('vinyl words (note 98e76cf2): a poster with words letters them in its ink; ?vinylWords=0 the plain sheet', () => {
  const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 }, g = globalThis as Record<string, unknown>;
  const ink = CHAIN_FRONTS.gallgall.vinyl[1].ink;
  const on = retailFrontTris({ template: 'gallgall', seed: 'g', letters: 3 }, e, 0, 6, 0, 3.6);
  g.__canalRecallVinylWords = false;
  try {
    const off = retailFrontTris({ template: 'gallgall', seed: 'g', letters: 3 }, e, 0, 6, 0, 3.6);
    assert.ok(on.length > off.length, `${on.length} vs ${off.length}`);
    assert.ok(on.some(t => t.hex === ink) || on.length - off.length >= 4, 'the words drawn');
    assert.deepEqual(JSON.stringify(retailFrontTris({ template: 'gallgall', seed: 'g' }, e, 0, 6, 0, 3.6)), JSON.stringify(retailFrontTris({ template: 'gallgall', seed: 'g' }, e, 0, 6, 0, 3.6)));
  } finally { delete g.__canalRecallVinylWords; }
});

test('a chain has its own door and its glass to the pavement (David 2026-12-25)', () => {
  const ah = retailDoor({ template: 'ah', seed: 'a' }, 0, 7)!, drug = retailDoor({ template: 'kruidvat', seed: 'a' }, 0, 7)!;
  assert.ok(Math.abs(ah.a1 - ah.a0 - CHAIN_FRONTS.ah.door.widthM) < 1e-9 && ah.depthM < 0.2, 'sliding leaves on the glass line');
  assert.ok(Math.abs((drug.a0 + drug.a1) / 2 - 3.5) < 1e-9, 'Kruidvat opens in the middle');
  // A door traced from a photo wins; so does the plain front of a pand that is no longer the chain's.
  assert.equal(retailDoor({ template: 'ah', seed: 'a', door: { a0: 2, a1: 3, depthM: 0.4 } }, 0, 7)!.a0, 2);
  assert.ok(retailDoor({ template: 'ah', seed: 'a', neutral: true }, 0, 7)!.depthM > 0.2);
  // The wall is cut where the glass stands: it was cut at the plain front's riser, and a strip of brick showed under the panes.
  const span = retailGlassSpan({ template: 'ah' }, 0, 3.6), plain = retailGlassSpan({ template: 'bakery' }, 0, 3.6);
  assert.equal(span.z0, CHAIN_FRONTS.ah.glazing.riserM); assert.ok(span.z1 > doorHead(0, 3.6));
  assert.deepEqual(plain, { z0: FRONT.riserM, z1: doorHead(0, 3.6) });
});
test('stands on the pavement leave the door free', () => {
  assert.deepEqual(standsClearOf(0, 8), [0.4, 7]);
  for (const door of [{ a0: 0.3, a1: 1.5 }, { a0: 3, a1: 5 }, { a0: 6.2, a1: 7.8 }]) for (const a of standsClearOf(0, 8, door)) assert.ok(a + 0.6 <= door.a0 || a >= door.a1, `${a} before ${door.a0}`);
  assert.deepEqual(standsClearOf(0, 2, { a0: 0.4, a1: 1.6 }), []);
});
