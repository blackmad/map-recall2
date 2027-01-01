// P1 #10 (lane storefronts-boutique-20261219): Bestseller bookshops previously drew one fixed colour theme on every
// branch. Vary the storefront palette per shop (stable by pand/shop id) across realistic Dutch bookshop colours
// (grachtengroen, oxblood, charcoal, slate blue, warm cream, walnut). Pure: imported by retailFront.ts and
// retailChainLook.ts.

export type BestsellerPalette = {
  readonly name: string;
  readonly fascia: string;
  readonly letters: string;
  readonly frame: string;
  readonly boardBg: string;
  readonly boardInk: string;
};

/** Realistic Dutch bookshop storefront palettes (fascia, lettering, pui frame, interior sign). No awning: whether
 *  a shop has one, and its colour, is a photo's or the brand's to say (shopPhotoFronts.ts), never this pick's (David
 *  2026-12-22, De Clercqstraat 46: a red awning where the shop's are black). */
export const BESTSELLER_PALETTES: readonly BestsellerPalette[] = [
  { name: 'grachtengroen', fascia: '#1f3828', letters: '#e8d49c', frame: '#1b2e22', boardBg: '#1f3828', boardInk: '#f6efe0' },
  { name: 'oxblood',       fascia: '#4e1e24', letters: '#f4ead8', frame: '#3a1a1e', boardBg: '#4e1e24', boardInk: '#f4ead8' },
  { name: 'charcoal',      fascia: '#222428', letters: '#f4f0e6', frame: '#2a2826', boardBg: '#222428', boardInk: '#f4f0e6' },
  { name: 'slateBlue',     fascia: '#24364a', letters: '#f2ece0', frame: '#1e2c3c', boardBg: '#24364a', boardInk: '#f4eee2' },
  { name: 'warmCream',     fascia: '#ece5d6', letters: '#2c241e', frame: '#4a3424', boardBg: '#3a281c', boardInk: '#f6efe0' },
  { name: 'walnut',        fascia: '#3a281e', letters: '#e6c88a', frame: '#2c1e16', boardBg: '#3a281e', boardInk: '#f2e6d0' },
];

/** Stable per-shop palette index (FNV-1a) for a Bestseller bookshop id / seed. */
export function bestsellerPaletteIndex(seed: string): number {
  let h = 2166136261;
  const s = `${seed}:bestsellerPalette`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % BESTSELLER_PALETTES.length;
}

/** Stable Dutch bookshop palette for a Bestseller shop by its pand/shop id. */
export function bestsellerPaletteFor(seed: string): BestsellerPalette {
  return BESTSELLER_PALETTES[bestsellerPaletteIndex(seed)];
}
