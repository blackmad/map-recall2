// Shopfronts read off a photo of the shop itself (David 2026-12-22, De Clercqstraat 46: "why is besteseller's awning red").
// A front's awning, board and frame come from here before any template, chain or palette says something, and its unit is as
// wide as the pand's unit list says: a photo settled it, so the trade's frontage cap (shopExtent.ts) does not cut it. The
// units themselves are laid in shopNoteFixes.ts (`layout`). Pure: the mesh worker, the world compiler and tests.

export type PhotoAwning = {
  /** The cloth, and its lettering. */
  hex: string; letters: string;
  /** Lettered on the slope: the name, and a smaller line under it. */
  word?: string; sub?: string;
  /** One awning per window: how many the photo shows over this front. */
  bays: number;
  /** How far it stands out, and how far it falls from the board's foot to its lower edge (m). */
  outM: number; dropM: number;
};
export type PhotoFront = {
  board?: { fascia: string; letters: string };
  /** The pui's frame. */
  frameHex?: string;
  /** The lettering on the board, where the template's own fixed word is wrong. */
  word?: string;
  awning?: PhotoAwning;
};
export type PhotoPand = {
  source: string;
  /** By template: every unit of that trade on the pand draws this front. */
  fronts: Readonly<Record<string, PhotoFront>>;
  /** What the photo shows on the shop's walls past its units: plain wall, not more shop windows. */
  rest?: 'wall';
};

const BESTSELLER_AWNING = { hex: '#2b2c2f', letters: '#f2f2ee', word: 'BESTSELLER', sub: 'MAGAZINES GIFTS BOOKS', outM: 1.05, dropM: 0.85 } as const;

export const PHOTO_FRONTS: Readonly<Record<string, PhotoPand>> = {
  'NL.IMBAG.Pand.0363100012159268': {
    source: "De Clercqstraat 46-48: David's photo of 2026-12 and the city panorama of 2025-07-03. A white band round the building, black awnings with white lettering (one on De Clercqstraat, three on Bilderdijkstraat), a black TOBACCO STORE board on the cut corner, then the stair house.",
    rest: 'wall',
    fronts: {
      bestseller: { board: { fascia: '#e4e3de', letters: '#4b4d50' }, frameHex: '#26272a', awning: { ...BESTSELLER_AWNING, bays: 3 } },
      tobacco: { board: { fascia: '#1f2023', letters: '#f2f2ee' }, frameHex: '#26272a', word: 'TOBACCO' },
    },
  },
};

export const photoPandOf = (id: string): PhotoPand | undefined => PHOTO_FRONTS[id];

/** What a photographed front puts in place of its template's look (retailFront.ts RetailFrontInput). */
export function photoFrontInput(photo: PhotoPand | undefined, template: string): { board?: { fascia: string; letters: string }; frameHex?: string; word?: string; ownWord?: true; photoAwning?: PhotoAwning; paint?: undefined; logo?: undefined } {
  const f = photo?.fronts[template];
  if (!f) return {};
  return { paint: undefined, logo: undefined, ...(f.board ? { board: f.board } : {}), ...(f.frameHex ? { frameHex: f.frameHex } : {}), ...(f.word ? { word: f.word, ownWord: true as const } : {}), ...(f.awning ? { photoAwning: f.awning } : {}) };
}
/** A photographed unit: its narrowest front (a cut corner's door), and the pier left at its wall's end (m). */
export const PHOTO_UNIT = { minM: 1.6, pierM: 0.05 } as const;

/** An awning as wide as a window: at most the photo's count over a front, and none narrower than this (m). */
const AWNING_MIN_M = 3.2, AWNING_GAP_M = 0.35;
/** The stretches [a0, a1] the photo's awnings cover on a front [s0, s1]: one each, with the pier's gap between them. */
export function awningBays(s0: number, s1: number, bays: number): Array<[number, number]> {
  const n = Math.max(1, Math.min(bays, Math.floor((s1 - s0) / AWNING_MIN_M))), w = (s1 - s0 - (n - 1) * AWNING_GAP_M) / n;
  return Array.from({ length: n }, (_, k) => [s0 + k * (w + AWNING_GAP_M), s0 + k * (w + AWNING_GAP_M) + w] as [number, number]);
}
