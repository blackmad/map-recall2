// Lane C (2026-12-11): the corrected c19 window set (`?c19Windows=1`) and the brick-tone proposal (`?brickTone=<s>`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRICK_TONE, BRICK_TONE_FAMILIES, C19_CORRECTED, C19_DEFAULT_POOL, brickToneHex, brickToneStrength, c19WindowsOn, presetGeometry } from './c19Windows.ts';
import { labHueChroma } from './brickTone.ts';
import * as off from '../bayLook.ts';

const g = globalThis as { __canalRecallC19Windows?: boolean; __canalRecallBrickTone?: number };
const traitsOf = (v: { paleAccents?: boolean; frameTone?: string; shape?: string; lintel?: string; proportions?: string }) => off.styleTraits(v);

test('flags default off, and read the URL, the global and the env', () => {
  assert.equal(c19WindowsOn(''), false);
  assert.equal(c19WindowsOn('?c19Windows=1'), true);
  assert.equal(c19WindowsOn('?c19Windows=0'), false);
  assert.equal(brickToneStrength(''), 0);
  assert.equal(brickToneStrength('?brickTone=0.5'), 0.5);
  assert.equal(brickToneStrength('?brickTone=7'), 1);
  assert.equal(brickToneStrength('?brickTone=x'), 0);
});

test('off: every c19 cell paints the preset as listed', () => {
  for (const e of off.BAY_ENTRIES) if (e.archetype === 'c19' && !e.smooth && !String(e.kind).startsWith('shop') && e.kind !== 'groundShop') {
    const v = off.bayVariant(e) as unknown as Record<string, unknown>;
    for (const [k, val] of Object.entries(off.BAY_STYLES.c19[e.style])) assert.deepEqual(v[k], val, `${e.style} ${e.kind} ${k}`);
    assert.equal(v.head, undefined); assert.equal(v.frameCm, undefined);
  }
});

test('on: same layer count and c19 cell count; 5-9 corrected, every other preset as before', async () => {
  g.__canalRecallC19Windows = true;
  // A second instance of the module, evaluated with the flag on (the query makes it a separate module).
  const onUrl = '../bayLook.ts?c19on';
  const on = await import(onUrl) as typeof off;
  delete g.__canalRecallC19Windows;
  assert.equal(on.BAY_LAYER_COUNT, off.BAY_LAYER_COUNT);
  const c19 = (m: typeof off) => m.BAY_ENTRIES.filter(e => e.archetype === 'c19').length;
  assert.equal(c19(on), c19(off));
  for (const e of on.BAY_ENTRIES) {
    const a = on.bayVariant(e), b = off.bayVariant(off.BAY_ENTRIES[e.layer]);
    if (e.archetype === 'c19' && C19_CORRECTED[e.style] && !e.smooth && !String(e.kind).startsWith('shop')) assert.equal(a.head, C19_CORRECTED[e.style].head);
    else assert.deepEqual(a, b, `layer ${e.layer}`);
  }
  // Selection reads the listed presets: a stated look picks the same index on and off.
  for (let i = 0; i < 200; i++) for (const spec of [{ pale: true }, { arch: true }, { pale: false, arch: true }, { dark: true }, { sash: 'six-over-six' as const }]) {
    const id = `036310001215${String(i).padStart(4, '0')}`;
    assert.equal(on.bayLookFor(id, 1895, 15, 'photo', 'quiet', undefined, undefined, null, undefined, spec).style, off.bayLookFor(id, 1895, 15, 'photo', 'quiet', undefined, undefined, null, undefined, spec).style);
  }
  // A generic c19 pand draws only corrected presets, in the pool's shares.
  const counts = new Map<number, number>();
  for (let i = 0; i < 2000; i++) { const s = on.bayLookFor(`p${i}`, 1895, 15, 'photo', 'quiet').style; counts.set(s, (counts.get(s) ?? 0) + 1); }
  assert.deepEqual([...counts.keys()].sort(), [5, 6, 7, 8, 9]);
  assert.ok(Math.abs(counts.get(5)! / 2000 - 0.3) < 0.05, `brick arch share ${counts.get(5)}`);
  // Another period and a recipe keep their picks.
  assert.equal(on.bayLookFor('p1', 1700, 15, 'photo', 'quiet').style, off.bayLookFor('p1', 1700, 15, 'photo', 'quiet').style);
});

test('corrected presets: the measured size, frame and panes, and each keeps its trait signature', () => {
  for (const [i, v] of Object.entries(C19_CORRECTED)) {
    const geo = presetGeometry(v), was = traitsOf(off.BAY_STYLES.c19[Number(i)]);
    assert.ok(geo.occupancy >= 0.63 && geo.occupancy <= 0.68, `${i} occupancy ${geo.occupancy}`);
    assert.ok(geo.heightShare >= 0.64 && geo.heightShare <= 0.72, `${i} height ${geo.heightShare}`);
    assert.ok(geo.panes <= 3, `${i} panes`);
    assert.equal(geo.frameCm, 9);
    // Traits as the painter shows them: white accents = a stone head; arched = an arch head; dark frames; tall.
    assert.equal(v.head!.startsWith('stone'), was.pale, `${i} pale`);
    assert.equal(v.head!.endsWith('arch'), was.arch, `${i} arch`);
    assert.equal(v.frameTone === 'dark', was.dark, `${i} dark`);
    assert.equal((v.proportions ?? 'tall') === 'tall', was.tall, `${i} tall`);
    // Lighter trim than the preset it replaces.
    assert.ok(geo.surroundShare < presetGeometry(off.BAY_STYLES.c19[Number(i)]).surroundShare, `${i} surround`);
  }
  assert.ok(C19_DEFAULT_POOL.every(i => C19_CORRECTED[i]));
});

test('brickToneHex: identity at 0; at 1 each family lands on its own hue and chroma, lightness kept', async () => {
  const sw = (await import('./wall-families.json', { with: { type: 'json' } })).default.swatches as Record<string, string[]>;
  const lab = (h: string) => labHueChroma([1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)));
  for (const family of BRICK_TONE_FAMILIES) for (const hex of sw[family]) {
    const t = BRICK_TONE[family];
    assert.equal(brickToneHex(hex, 0, family), hex);
    const a = lab(hex), b = lab(brickToneHex(hex, 1, family)), c = lab(brickToneHex(hex, 0.5, family));
    assert.ok(Math.abs(b.L - a.L) < 0.6, `${family} ${hex} L ${a.L} -> ${b.L}`);
    assert.ok(Math.abs(b.chroma - a.chroma * t.chromaKeep) < 1, `${family} ${hex} C ${a.chroma} -> ${b.chroma}`);
    assert.ok(Math.abs(b.hue - t.hueTarget) < 2.5, `${family} ${hex} hue ${a.hue} -> ${b.hue}`);
    assert.ok(c.chroma <= a.chroma + 0.5 && c.chroma >= b.chroma - 0.5, `${family} ${hex} half`);
  }
  // Red lands on the photographed red (Kinkerstraat 1903: hue 47-51), not on the brown target.
  const red = lab(brickToneHex('#9f533a', 1, 'red-brick'));
  assert.ok(red.hue > 46 && red.hue < 52, `red hue ${red.hue}`);
  assert.equal(brickToneHex('nope', 1), 'nope');
  assert.equal(brickToneHex('#9f533a', 1, 'light-paint'), '#9f533a');
});

test('brickTone in bayLookFor: drawn brick only, never a spec, off by default', () => {
  const at = [4.8664, 52.3618] as const;
  const draw = (id: string, spec?: { pale?: boolean }) => off.bayLookFor(id, 1900, 15, 'photo', 'quiet', undefined, undefined, null, undefined, spec, at, id).wallHex;
  let changed = 0;
  for (let i = 0; i < 60; i++) {
    const id = `brick-tone-${i}`, base = draw(id);
    g.__canalRecallBrickTone = 1;
    const toned = draw(id), spec = draw(id, { pale: true });
    delete g.__canalRecallBrickTone;
    assert.equal(spec, draw(id, { pale: true }), 'a described house keeps its wall');
    if (toned !== base) changed++;
    // Lightness within 2 %.
    const l = (h: string) => labHueChroma([1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16))).L;
    assert.ok(Math.abs(l(toned) - l(base)) / l(base) < 0.02, `${id} ${base} -> ${toned}`);
  }
  assert.ok(changed > 20, `changed ${changed} of 60`);
});
