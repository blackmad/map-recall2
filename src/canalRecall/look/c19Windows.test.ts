// Lane C (2026-12-11): the corrected c19 window set (`?c19Windows=1`) and the brick-tone proposal (`?brickTone=<s>`).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRICK_TONE, BRICK_TONE_FAMILIES, C19_CORRECTED, C19_DEFAULT_POOL, brickToneHex, brickToneStrength, c19WindowsOn, C19_WINDOWS_DEFAULT, BRICK_TONE_DEFAULT, presetGeometry } from './c19Windows.ts';
import { labHueChroma } from './brickTone.ts';
// Pass 4: the three flags are on by default. `off` is bayLook evaluated with all three set to 0 (the earlier draw).
const g0 = globalThis as Record<string, unknown>;
g0.__canalRecallC19Windows = false; g0.__canalRecallModernWindows = false; g0.__canalRecallBrickTone = 0;
const offUrl = '../bayLook.ts?off';
const off = await import(offUrl) as typeof import('../bayLook.ts');

const g = globalThis as { __canalRecallC19Windows?: boolean; __canalRecallBrickTone?: number };
const traitsOf = (v: { paleAccents?: boolean; frameTone?: string; shape?: string; lintel?: string; proportions?: string }) => off.styleTraits(v);

test('flags take their named defaults (pass 4), and read the URL, the global and the env; zero restores the earlier draw', () => {
  assert.equal(c19WindowsOn(''), C19_WINDOWS_DEFAULT);
  assert.equal(c19WindowsOn('?c19Windows=1'), true);
  assert.equal(c19WindowsOn('?c19Windows=0'), false);
  assert.equal(brickToneStrength(''), BRICK_TONE_DEFAULT);
  assert.equal(brickToneStrength('?brickTone=0'), 0);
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
  g.__canalRecallC19Windows = false;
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
    // Pass 3b: a T-window (three lights) or a toplight over one light (two); never the four of paired-transom.
    assert.ok(v.sash === 't-window' ? geo.panes === 3 : geo.panes === 2, `${i} panes`);
    assert.equal(geo.frameCm, 9);
    // Traits as the painter shows them: white accents = a stone head or (pass 3) a white keystone in a brick arch;
    // arched = an arch head; dark frames; tall. No preset draws a white arched hood.
    assert.equal(v.head!.startsWith('stone') || !!v.keystone, was.pale, `${i} pale`);
    assert.notEqual(v.head, 'stone-arch', `${i} white hood`);
    assert.equal(v.head!.endsWith('arch'), was.arch, `${i} arch`);
    assert.equal(v.frameTone === 'dark', was.dark, `${i} dark`);
    assert.equal((v.proportions ?? 'tall') === 'tall', was.tall, `${i} tall`);
    // Lighter trim than the preset it replaces.
    assert.ok(geo.surroundShare < presetGeometry(off.BAY_STYLES.c19[Number(i)]).surroundShare, `${i} surround`);
  }
  assert.ok(C19_DEFAULT_POOL.every(i => C19_CORRECTED[i]));
  // The pool's T-window share is the typed bodies' 64 % (one sash per preset).
  const t = C19_DEFAULT_POOL.filter(i => C19_CORRECTED[i].sash === 't-window').length / C19_DEFAULT_POOL.length;
  assert.ok(Math.abs(t - 0.64) < 0.05, `T share ${t}`);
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
  // Before the brick refit (look/wallFit.ts, which corrects described houses too).
  const w = globalThis as { __canalRecallWallFit?: boolean };
  w.__canalRecallWallFit = false;
  const at = [4.8664, 52.3618] as const;
  const draw = (id: string, spec?: { pale?: boolean }) => off.bayLookFor(id, 1900, 15, 'photo', 'quiet', undefined, undefined, null, undefined, spec, at, id).wallHex;
  let changed = 0;
  for (let i = 0; i < 60; i++) {
    const id = `brick-tone-${i}`, base = draw(id);
    g.__canalRecallBrickTone = 1;
    const toned = draw(id), spec = draw(id, { pale: true });
    g.__canalRecallBrickTone = 0;
    assert.equal(spec, draw(id, { pale: true }), 'a described house keeps its wall');
    if (toned !== base) changed++;
    // Lightness within 2 %.
    const l = (h: string) => labHueChroma([1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16))).L;
    assert.ok(Math.abs(l(toned) - l(base)) / l(base) < 0.02, `${id} ${base} -> ${toned}`);
  }
  delete w.__canalRecallWallFit;
  assert.ok(changed > 20, `changed ${changed} of 60`);
});

test('pass 3: on, every pand of a wall run draws one c19 preset; no run, each pand its own', async () => {
  g.__canalRecallC19Windows = true;
  const onUrl = '../bayLook.ts?c19run';
  const on = await import(onUrl) as typeof off;
  g.__canalRecallC19Windows = false;
  // A buurt whose c19 era draws every trait half the time: the per-pand draw scatters, the run's does not.
  const profile = { eras: { c19: { n: 40, paleAccentShare: 0.5, darkFrameShare: 0.2, archShare: 0.5, tallShare: 0.5 } } } as unknown as Parameters<typeof off.bayLookFor>[7];
  const style = (id: string, run?: string) => on.bayLookFor(id, 1900, 15, 'photo', 'quiet', undefined, undefined, profile, undefined, undefined, undefined, id, run ? { seed: run } : null).style;
  const runs = new Set<number>();
  for (const seed of ['run-a', 'run-b', 'run-c', 'run-d', 'run-e', 'run-f']) {
    const picks = new Set(Array.from({ length: 12 }, (_, i) => style(`${seed}-pand-${i}`, seed)));
    assert.equal(picks.size, 1, `${seed}: ${[...picks]}`);
    runs.add([...picks][0]);
  }
  assert.ok(runs.size > 1, 'runs still differ from one another');
  assert.ok(new Set(Array.from({ length: 12 }, (_, i) => style(`lone-pand-${i}`))).size > 1, 'no run: the pand draws');
});

test('pass 3b: the T-window maps to MUNTIN.tWindow; with both flags off no cell references it', async () => {
  const { MUNTIN, canvasWindows } = await import('./windowTable.ts');
  assert.equal(MUNTIN.tWindow, 6);
  assert.ok(canvasWindows({ archetype: 'c19', kind: 'upper', ...C19_CORRECTED[5] }).windows.every(w => w.muntin === MUNTIN.tWindow));
  // The buurt kit's casement cells (bayLook.ts PLAN_ZUID_CASEMENT, their own flag) paint the same glazing whatever these two flags say.
  for (const e of off.BAY_ENTRIES) if (off.bayVariant(e).archetype !== 'school') for (const w of canvasWindows(off.bayVariant(e)).windows) assert.notEqual(w.muntin, MUNTIN.tWindow, `layer ${e.layer}`);
});

test('pass 4: with nothing set the flags take their defaults; the zeros draw the earlier picks; a page global reaches the workers', async () => {
  // The default instance, evaluated as the flipped default would be (the globals true / 1).
  g0.__canalRecallC19Windows = true; g0.__canalRecallModernWindows = true; g0.__canalRecallBrickTone = 1;
  const defUrl = '../bayLook.ts?default';
  const def = await import(defUrl) as typeof off;
  g0.__canalRecallC19Windows = false; g0.__canalRecallModernWindows = false; g0.__canalRecallBrickTone = 0;
  let generic = 0;
  for (let i = 0; i < 300; i++) {
    const on = def.bayLookFor(`p${i}`, 1895, 15, 'photo', 'quiet'), was = off.bayLookFor(`p${i}`, 1895, 15, 'photo', 'quiet');
    assert.ok([5, 6, 7, 8, 9].includes(on.style), `default ${on.style}`);
    if (on.c19Generic) generic++;
    assert.equal((was as { c19Generic?: boolean }).c19Generic, undefined);
    // The zeros: the legacy draw (any c19 preset the old ladder picks, not the corrected pool).
    assert.equal(was.style, off.bayLookFor(`p${i}`, 1895, 15, 'photo', 'quiet').style);
  }
  assert.equal(generic, 300);
  // The zeros paint the legacy cells and draw the legacy ladder: picks differ from the default's on some pands.
  assert.ok(Array.from({ length: 300 }, (_, i) => off.bayLookFor(`p${i}`, 1895, 15, 'photo', 'quiet').style !== def.bayLookFor(`p${i}`, 1895, 15, 'photo', 'quiet').style).some(Boolean));
  assert.equal(off.bayVariant(off.BAY_ENTRIES.find(e => e.archetype === 'c19' && e.style === 7 && e.kind === 'upper')!).head, undefined);
  assert.equal(def.bayVariant(def.BAY_ENTRIES.find(e => e.archetype === 'c19' && e.style === 7 && e.kind === 'upper')!).head, 'brick-arch');
  const { withWorkerFlags } = await import('../engine/workerPool.ts');
  assert.match(withWorkerFlags('w.js', ''), /c19Windows=0/);
  assert.match(withWorkerFlags('w.js', ''), /modernWindows=0/);
  assert.match(withWorkerFlags('w.js', ''), /brickTone=0/);
  assert.match(withWorkerFlags('w.js', '?c19Windows=1'), /c19Windows=1/);
  assert.doesNotMatch(withWorkerFlags('w.js', '?c19Windows=1'), /c19Windows=0/);
});

test('pass 4c: statedPick, head first then the lights; nothing stated keeps the pick', async () => {
  const { statedPick, statedWindowsOf, SASH_ONE_OVER_ONE_LIMIT } = await import('./c19Windows.ts');
  assert.deepEqual(statedPick(7, null), { style: 7 });
  assert.deepEqual(statedPick(2, { kind: 'sash' }), { style: 2 });
  // keystone
  assert.equal(statedPick(5, { head: 'segmental', ring: { colour: 'stone', style: 'blocks', keystone: true } }).style, 7);
  assert.equal(statedPick(7, { head: 'segmental', ring: { colour: 'band', style: 'solid' } }).style, 5);
  assert.equal(statedPick(7, { surround: 'jack-blocks' }).style, 3);
  assert.equal(statedPick(7, { kind: 't-window' }).style, 7, 'an undescribed head keeps its draw');
  assert.equal(statedPick(7, { surround: 'keystone' }).style, 7);
  // stone lintel
  assert.equal(statedPick(9, { surround: 'stone-lintel' }).style, 1);
  // surround with no head shape
  assert.equal(statedPick(6, { surround: 'jack-blocks' }).style, 8);
  assert.equal(statedPick(9, { surround: 'keystone' }).style, 7);
  // head shape
  assert.equal(statedPick(6, { head: 'segmental' }).style, 5);
  assert.equal(statedPick(8, { head: 'segmental', ring: { colour: 'stone', style: 'none', keystone: true } }).style, 7);
  assert.equal(statedPick(5, { head: 'flat' }).style, 6);
  assert.equal(statedPick(7, { head: 'flat', surround: 'jack-blocks' }).style, 8);
  // 1-over-1 sash: a light over one light where the head allows, the limit always listed
  assert.deepEqual(statedPick(7, { kind: 'sash' }), { style: 6, rule: 'sash-1-over-1', limit: SASH_ONE_OVER_ONE_LIMIT });
  assert.deepEqual(statedPick(8, { kind: 'sash' }), { style: 8, limit: SASH_ONE_OVER_ONE_LIMIT });
  assert.equal(statedPick(5, { kind: 'sash', head: 'segmental' }).style, 5, 'a stated arch holds the head');
  assert.equal(statedPick(6, { kind: 't-window', frameDark: true }).style, 9);
  assert.equal(statedPick(6, { kind: 't-window', frameDark: false }).style, 6);
  // the reader
  assert.equal(statedWindowsOf({}), null);
  assert.deepEqual(statedWindowsOf({ fronts: [{ windows: 'sash', windowHead: { kind: 'segmental', archRing: { colour: 'stone', style: 'none', keystone: true } }, windowSurround: 'sill' }], palette: { frame: 'white' } }),
    { kind: 'sash', head: 'segmental', ring: { colour: 'stone', style: 'none', keystone: true }, surround: 'sill', frameDark: false });
});

test('pass 4c: no corrected c19 cell changes an opening count', async () => {
  const { canvasWindows } = await import('./windowTable.ts');
  for (const [i, v] of Object.entries(C19_CORRECTED)) for (const kind of ['upper', 'ground', 'groundDoor'] as const)
    assert.equal(canvasWindows({ archetype: 'c19', kind, ...v }).windows.length, canvasWindows({ archetype: 'c19', kind, ...off.BAY_STYLES.c19[Number(i)] }).windows.length, `${i} ${kind}`);
});
