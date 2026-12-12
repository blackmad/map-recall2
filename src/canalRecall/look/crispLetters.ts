// Lane shop-small-fixes-20261211 (note 8124834c, Bilderdijkstraat, "why blurry", the Swapfiets board): the lettering
// pages (the logo atlases, the three type faces and, at level 2, the chain logo pages) are published at 512 px but go
// into the look atlas at its cell side, 256 px on desktop (128 on touch), so a word on a board is drawn from a
// quarter of its pixels. `?crispLetters=1` (desktop only, the city look's facade chunks) keeps those pages at 512 px in
// a small array of their own; the facade shader samples it for a lettering layer (roofTier.ts FACADE_TIER_GLSL,
// CRISP_LETTERS) and the atlas for everything else. `?crispLetters=2` adds the chain logo pages
// (CHAIN_LOGO_PAGES, 13 since the 2026-12-11 repack).
// The desktop default is CRISP_LETTERS_DESKTOP_DEFAULT (0: the aerial pose's program/GPU ceilings, lane crisp-letters-20261212).
// Off (`?crispLetters=0`, touch) no define, no texture and no uniform value change: every program and buffer is as before.
import { retailLogoLayer } from '../retailLogos.js';
import { CHAIN_LOGO_BASE, TYPE_BASE } from '../retailPages.js';
import { TYPE_FACES } from '../retailTypeFaces.js';
import { CHAIN_LOGO_PAGES } from '../retailChainLogos.js';
import { arrayTextureBytes } from './texturePolicy.js';

/** The lettering pages' own side: the published PNGs' (materials/retail-logos/*.png are 512 x 512). */
export const CRISP_LETTER_PX = 512;

type G = { location?: { search?: string }; matchMedia?: (q: string) => { matches: boolean } } & Record<string, unknown>;

/**
 * The level a desktop page takes when the URL does not ask (lane crisp-letters-20261212, David 2026-12-12 "why still
 * blurry text for swapfiets? (maybe others?)"). Level 1 is a clear visible win at street level (Bilderdijkstraat
 * Freewheel/Swapfiets) but at the frame-count gate's aerial-marineterrein-user pose it takes programs 32 -> 33 (ceiling 32)
 * and resident GPU 473 -> 484 MB (ceiling 480), so it stays 0 until that is resolved or the ceiling is raised (David's
 * call). One constant flips it: touch pointers stay 0, `?crispLetters=0` turns it off, Node and workers stay 0.
 */
export const CRISP_LETTERS_DESKTOP_DEFAULT: 0 | 1 | 2 = 0;

/** 0 off, 1 the logo atlases and type faces (5 pages), 2 also the chain logo pages. Touch pointers: always 0. */
export function crispLettersLevel(): 0 | 1 | 2 {
  const g = globalThis as G;
  const forced = g.__canalRecallCrispLetters;
  if (typeof forced === 'number') return forced === 2 ? 2 : forced === 1 ? 1 : 0;
  const asked = /[?&]crispLetters=([012])\b/.exec(g.location?.search ?? '')?.[1];
  if (asked === '0') return 0;
  if (typeof g.matchMedia !== 'function' || g.matchMedia('(pointer: coarse)').matches) return 0;
  if (asked === '1' || asked === '2') return asked === '2' ? 2 : 1;
  return CRISP_LETTERS_DESKTOP_DEFAULT;
}
export const crispLettersOn = (): boolean => crispLettersLevel() > 0;

/**
 * Where the crisp pages sit: the atlas layers [logo, logo + 2) are pages 0 and 1, [logo + TYPE_BASE, logo + TYPE_BASE + n)
 * pages 2.. (the type faces, then the chain pages, contiguous in retailPages.ts). As the shader's vec4
 * (logo, 2, TYPE_BASE, n).
 */
export function crispLetterMap(level: 1 | 2, logo = retailLogoLayer()): [number, number, number, number] {
  const n = TYPE_FACES.length + (level === 2 ? CHAIN_LOGO_PAGES : 0);
  if (CHAIN_LOGO_BASE !== TYPE_BASE + TYPE_FACES.length) throw new Error('crispLetters: the chain pages no longer follow the type faces');
  return [logo, 2, TYPE_BASE, n];
}

/** The crisp page for an atlas layer, or -1 (the shader's mapping, for tests and the painter). */
export function crispPageOf(layer: number, map: readonly [number, number, number, number]): number {
  const off = layer - map[0];
  if (off >= 0 && off < map[1]) return off;
  if (off >= map[2] && off < map[2] + map[3]) return off - map[2] + map[1];
  return -1;
}

/** Pages in the crisp array. */
export const crispPageCount = (map: readonly [number, number, number, number]): number => map[1] + map[3];

/** GPU bytes of the crisp arrays (colour RGBA8 + mask R8 as look/maskPacking.ts packs them, full mip chain). */
export function crispLetterBytes(pages: number, side = CRISP_LETTER_PX, maskChannels = 1): number {
  return arrayTextureBytes(side, pages, 4) + arrayTextureBytes(side, pages, maskChannels);
}

/** The atlas layer each crisp page copies (the inverse of crispPageOf). */
export function crispPageLayers(map: readonly [number, number, number, number]): number[] {
  const out: number[] = [];
  for (let k = 0; k < map[1]; k++) out.push(map[0] + k);
  for (let k = 0; k < map[3]; k++) out.push(map[0] + map[2] + k);
  return out;
}
