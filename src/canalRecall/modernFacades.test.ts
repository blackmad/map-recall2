import './testing/wallSurfaceOff.js';
import './testing/newbuildFamilyOff.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buurtKitEnabled } from './buurtGenerator/kitFlag.js';
import { BAY_LAYER_COUNT, BAY_STYLES, bayLookFor } from './bayLook.js';
import { MODERN_STYLE, MODERN_WALLS, modernEraFor, modernUseFor, modernVocabulary } from './modernFacades.js';
import { buurtProfileAt } from './buurtProfiles/data.js';
import { newbuildFamilyEnabled } from './contemporaryFamily.js';
import { modernBlockSeed, modernFrameStyle, modernWindowsOn } from './look/modernWindows.js';
// Lane C (pass 4c): `?modernWindows` is on by default, so a generic pre-1995 pand on a dark-frame preset draws its light
// twin unless its block keeps the grey-blue (look/modernWindows.ts modernFrameStyle). `zeros` is bayLook with the four
// window flags at 0 (the earlier draw), for the twin assertion below.
const g0 = globalThis as Record<string, unknown>;
const saved = [g0.__canalRecallC19Windows, g0.__canalRecallModernWindows, g0.__canalRecallBrickTone, g0.__canalRecallPostwarWindows];
g0.__canalRecallC19Windows = false; g0.__canalRecallModernWindows = false; g0.__canalRecallBrickTone = 0; g0.__canalRecallPostwarWindows = false;
const zerosUrl = './bayLook.js?zeros';
const zeros = await import(zerosUrl) as typeof import('./bayLook.js');
[g0.__canalRecallC19Windows, g0.__canalRecallModernWindows, g0.__canalRecallBrickTone, g0.__canalRecallPostwarWindows] = saved;

const BUURT_PROFILES_FOR_TEST = buurtProfileAt(4.8821, 52.3768);

// 9... is no BAG gemeente code: these synthetic ids never meet a measured pand in modern-pand-walls.json (0363...121xxxxx did once the wide pass measured it).
const ids = Array.from({ length: 1000 }, (_, i) => `NL.IMBAG.Pand.93631000121${String(i).padStart(5, '0')}`);

test('preset indices name the presets they claim', () => {
  const m = BAY_STYLES.modern;
  assert.equal(m[MODERN_STYLE.brick].wallMaterial, 'brick');
  assert.equal(m[MODERN_STYLE.brickDark].wallMaterial, 'brick');
  assert.equal(m[MODERN_STYLE.brickDark].frameTone, 'dark');
  assert.equal(m[MODERN_STYLE.smoothDark].frameTone, 'dark');
  assert.equal(m[MODERN_STYLE.ribbon].family, 'ribbon');
  assert.equal(m[MODERN_STYLE.curtain].family, 'curtain');
  assert.equal(m[MODERN_STYLE.gallery].facadeAssembly, 'stacked-open-balcony');
  // No new texture layers: the vocabulary only selects presets already in the array (the contemporary family's own
  // table, `?newbuildFamily=1`, is pinned in contemporaryFamilyOn.test.ts).
  // The buurt kit (default on) adds its two Plan Zuid upper cells and shares the restrained shop cells (bayLook.ts), so
  // the procedural array stays within 256 with the family off as well (64 + 185 + 1).
  assert.equal(BAY_LAYER_COUNT, newbuildFamilyEnabled() ? 181 : buurtKitEnabled() ? 185 : 191);
});

test('pre-1945 and undated buildings never take the modern vocabulary', () => {
  for (const id of ids.slice(0, 200)) for (const year of [null, 1650, 1880, 1930, 1944]) assert.equal(modernVocabulary({ id, year, heightM: 20, footprintM2: 3000 }), null);
  assert.equal(modernEraFor(1944), null);
  assert.equal(modernEraFor(1945), 'reconstruction');
  assert.equal(modernEraFor(1980), 'renewal');
});

test('bayLookFor is byte-identical before 1945, without facts, and off the photo look', () => {
  for (const [i, id] of ids.entries()) {
    const year = [1620, 1870, 1905, 1925, 1944, null][i % 6], h = 8 + (i % 30);
    const facts = { footprintM2: 200 + i * 7, buildingType: i % 9 === 0 ? 'office' : null };
    for (const profile of [null, BUURT_PROFILES_FOR_TEST]) assert.deepEqual(bayLookFor(id, year, h, 'photo', undefined, undefined, undefined, profile, facts), bayLookFor(id, year, h, 'photo', undefined, undefined, undefined, profile));
  }
});

test('a recipe and a measured period wall still win', () => {
  const id = ids[3];
  const measured = bayLookFor(id, 1990, 15, 'photo', undefined, undefined, '#123456', null, { footprintM2: 500 });
  assert.equal(measured.wallHex, '#123456');
});

test('era x use picks: renewal housing is brick, late-modern offices are banded, curtain only on tall blocks', () => {
  const share = (year: number, heightM: number, footprintM2: number, buildingType: string | null, pred: (s: string) => boolean) =>
    ids.filter(id => pred(modernVocabulary({ id, year, heightM, footprintM2, buildingType })!.style)).length / ids.length;
  assert.ok(share(1988, 15, 600, null, s => s.startsWith('brick')) >= 0.8, 'renewal housing mostly brick');
  assert.ok(share(1970, 24, 2500, null, s => s === 'ribbon' || s === 'curtain') >= 0.6, 'late-modern office mostly banded');
  assert.ok(share(1972, 14, 600, null, s => s === 'gallery') >= 0.2, 'late-modern housing has gallery stacks');
  assert.equal(share(2010, 12, 3000, 'office', s => s === 'curtain'), 0, 'no curtain below 15 m');
  assert.equal(share(1960, 9, 300, null, s => s === 'gallery'), 0, 'no gallery below 11 m');
  assert.ok(share(2010, 30, 3000, 'office', s => s === 'curtain') >= 0.3);
});

test('use: OSM type first, then the deep post-war footprint proxy', () => {
  assert.equal(modernUseFor({ id: 'a', year: 1990, heightM: 10, buildingType: 'office' }), 'office');
  assert.equal(modernUseFor({ id: 'a', year: 1990, heightM: 10, buildingType: 'retail' }), 'shop');
  assert.equal(modernUseFor({ id: 'a', year: 1968, heightM: 20, footprintM2: 2000 }), 'office');
  assert.equal(modernUseFor({ id: 'a', year: 1990, heightM: 20, footprintM2: 2000 }), 'housing');
  assert.equal(modernUseFor({ id: 'a', year: 1968, heightM: 12, footprintM2: 2000 }), 'housing');
});

test('deterministic, brick walls take brick swatches and smooth walls concrete or render', () => {
  const brick = new Set([...MODERN_WALLS['brick-buff'], ...MODERN_WALLS['brick-red'], ...MODERN_WALLS['brick-dark']]);
  for (const id of ids) {
    const f = { id, year: 1950 + (hash(id) % 75), heightM: 9 + (hash(id) % 25), footprintM2: 300 + (hash(id) % 3000) };
    const v = modernVocabulary(f)!;
    assert.deepEqual(v, modernVocabulary(f));
    const isBrick = BAY_STYLES.modern[v.styleIndex].wallMaterial === 'brick';
    assert.equal(brick.has(v.wall), isBrick, `${id} ${v.style} ${v.wall}`);
    const look = bayLookFor(id, f.year, f.heightM, 'photo', undefined, undefined, undefined, null, f);
    const off = zeros.bayLookFor(id, f.year, f.heightM, 'photo', undefined, undefined, undefined, null, f);
    // The contemporary family (`?newbuildFamily=1`) outranks the vocabulary for 2005+ housing (bayLook.ts bayLookFor).
    if (look.contemporary) { assert.ok(newbuildFamilyEnabled()); assert.equal(look.style, look.contemporary.styleIndex); continue; }
    assert.equal(look.wallHex, v.wall);
    assert.equal(off.wallHex, v.wall);
    // Window flags at 0: the vocabulary's preset as listed; on (the default): its frame twin.
    assert.equal(off.style, v.styleIndex);
    // Generated housing of 1945-2004 takes its complex's post-war cell, painted walls too (look/postwarWindows.ts).
    if (look.postwarGrid) { assert.ok(f.year < 2005 && v.use === 'housing'); assert.ok([4, 5, 11].includes(look.style) || (f.year >= 1985 && look.style <= 3)); continue; }
    // Presets 4 and 5 paint those cells now, so any other front that picks one takes its smooth twin.
    const own = modernWindowsOn() ? modernFrameStyle(v.styleIndex, f.year, modernBlockSeed(id, f.year, f.heightM, undefined), id) : v.styleIndex;
    assert.equal(look.style, own === 5 ? 3 : own === 4 ? 2 : own);
    if (v.style === 'ribbon' || v.style === 'curtain') { assert.equal(look.accentHex, v.accent); assert.equal(off.accentHex, v.accent); }
  }
});

function hash(s: string): number { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

test('a measured modern era decides the wall and the material; banded offices keep concrete', () => {
  const painted = { n: 20, walls: [['#e8e6e0', 1]] as const };
  const brick = { n: 20, walls: [['#5a463e', 1]] as const };
  for (const id of ids.slice(0, 300)) {
    const f = { id, year: 1986, heightM: 14, footprintM2: 700 };
    const p = modernVocabulary(f, painted)!, b = modernVocabulary(f, brick)!;
    assert.equal(p.wall, '#e8e6e0'); assert.notEqual(BAY_STYLES.modern[p.styleIndex].wallMaterial, 'brick');
    assert.equal(b.wall, '#5a463e'); assert.equal(BAY_STYLES.modern[b.styleIndex].wallMaterial, 'brick');
    assert.deepEqual(modernVocabulary(f, { n: 3 }), modernVocabulary(f));
    const office = { id, year: 1970, heightM: 24, footprintM2: 2500 }, o = modernVocabulary(office)!;
    if (o.style === 'ribbon' || o.style === 'curtain') assert.deepEqual(modernVocabulary(office, brick), o);
  }
});

test('a building\'s own measured wall beats the buurt mix and sets the material', () => {
  const brick = { n: 20, walls: [['#5a463e', 1]] as const };
  for (const id of ids.slice(0, 200)) {
    const f = { id, year: 1992, heightM: 14, footprintM2: 700 };
    const r = modernVocabulary(f, brick, { hex: '#d8d4cc', painted: true })!;
    assert.equal(r.wall, '#d8d4cc'); assert.equal(r.family, 'own-paint'); assert.notEqual(BAY_STYLES.modern[r.styleIndex].wallMaterial, 'brick');
    const b = modernVocabulary(f, null, { hex: '#4a4442', painted: false })!;
    assert.equal(b.family, 'own-brick'); assert.equal(BAY_STYLES.modern[b.styleIndex].wallMaterial, 'brick');
  }
});
