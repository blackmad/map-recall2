/**
 * What a houseboat is made of: its wall and hull colour, its window frames and its roof edge (lane canals, 2026-12-23).
 *
 * David on a row on the Singelgracht (note 57ac4371): "boats look a bit ... flat? heavy?". Beside photos of that row:
 * the walls were one smooth candy colour picked by a hash (pink, sky blue, ochre) where the real ones are stained or
 * white-painted boards; the roof was a 20 cm slip of white where the real one is a deep board standing out over the
 * wall; panes lay in the wall's own plane.
 *
 * Colours are read per boat from the city's panoramas taken from the water (houseboat-looks.json, made by
 * scripts/houseboat-kinds/looks/; a second look by eye, colours.py, corrected 248 of them): 1,894 boats have one. A boat nobody photographed takes a colour from the boats that
 * were, in the shares they have, so an unread row looks like a read one. `?boatLook=0` draws the boats of before.
 */
import type { Houseboat, HouseboatKind } from './houseboats.js';
import type { PackedShape } from './houseboatShape.js';
import type { PackedWindows } from './houseboatWindows.js';

export interface HouseboatColours { /** Cabin wall, as photographed (sRGB, brought to a common white). */ wall?: string; /** A ship's hull side. */ hull?: string }
export interface HouseboatLooks { looks: Readonly<Record<string, HouseboatColours>>; /** Measured shapes (scripts/houseboat-kinds/shapes.ts, houseboatShape.ts). */ shapes?: Readonly<Record<string, PackedShape>>; /** The hull the photo from the water shows, where the aerial photo or the outline said another. */ forms?: Readonly<Record<string, HouseboatKind>>; /** The openings a photo shows (scripts/houseboat-kinds/windows/, houseboatWindows.ts). */ windows?: Readonly<Record<string, PackedWindows>> }

/** The boats with the colours and the shape read for them. */
export function withLooks<B extends Houseboat>(boats: readonly B[], looks: HouseboatLooks | null | undefined): B[] {
  return boats.map(b => { const colours = looks?.looks?.[b.id], shape = looks?.shapes?.[b.id], form = looks?.forms?.[b.id], windows = looks?.windows?.[b.id]; return colours || shape || form || windows ? { ...b, ...(colours ? { colours } : {}), ...(shape ? { shape } : {}), ...(form ? { form } : {}), ...(windows ? { windows } : {}) } : b; });
}

let cached: boolean | undefined;
/** Default on; `?boatLook=0` (HOUSEBOAT_LOOK=0, or the global `__canalRecallBoatLook` false) draws the boats of before. */
export function houseboatLookOn(): boolean {
  const g = globalThis as { __canalRecallBoatLook?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallBoatLook === 'boolean') return g.__canalRecallBoatLook;
  return (cached ??= !/[?&]boatLook=0\b/.test(g.location?.search ?? '') && g.process?.env?.HOUSEBOAT_LOOK !== '0');
}

let formsCached: boolean | undefined;
/** Default on; `?boatForms=0` (HOUSEBOAT_FORMS=0, or the global `__canalRecallBoatForms` false) draws one box a boat again. */
export function houseboatFormsOn(): boolean {
  const g = globalThis as { __canalRecallBoatForms?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallBoatForms === 'boolean') return g.__canalRecallBoatForms;
  return (formsCached ??= !/[?&]boatForms=0\b/.test(g.location?.search ?? '') && g.process?.env?.HOUSEBOAT_FORMS !== '0');
}

type Shares = readonly (readonly [hex: string, boats: number])[];
/** The read colours by kind, in twelve groups with the boats in each (scripts/houseboat-kinds/looks/collect.py prints them). */
const WALLS: Readonly<Record<HouseboatKind, Shares>> = {
  ark: [['#dee0db', 217], ['#6f6b67', 165], ['#5b524e', 139], ['#938b85', 138], ['#c7cac6', 116], ['#a7a9a8', 96], ['#3f3936', 90], ['#4a4c55', 75], ['#806052', 70], ['#c4bba0', 45], ['#b58669', 26], ['#8e3b49', 15]],
  hullbox: [['#3f3d3e', 63], ['#dcddd9', 60], ['#585757', 58], ['#2a2528', 32], ['#766f70', 30], ['#61534a', 28], ['#bdbbaf', 27], ['#8e8a82', 25], ['#9fa4ac', 16], ['#444d63', 10], ['#797164', 10], ['#894641', 4]],
  barge: [['#4a4647', 33], ['#d5d4d1', 33], ['#363436', 29], ['#635856', 27], ['#919ea9', 13], ['#5c626a', 13], ['#79756d', 12], ['#363b49', 8], ['#908d8b', 8], ['#47504b', 8], ['#614044', 7], ['#ba4435', 2]],
};
const HULLS: Shares = [['#3b383a', 98], ['#302d34', 68], ['#42424a', 76], ['#4c4944', 72], ['#5a5c62', 62], ['#7e7f85', 41], ['#1f1920', 44], ['#c5c6c5', 34], ['#5e5353', 33], ['#776c5f', 22], ['#662f34', 9]];
/** An ark's pontoon: concrete with a wet, weedy foot. */
const PONTOONS = ['#6b6c67', '#5f5f59', '#777870', '#565c5c'] as const;

const fromShares = (shares: Shares, r: number): string => {
  let at = r * shares.reduce((n, [, k]) => n + k, 0);
  for (const [hex, n] of shares) if ((at -= n) < 0) return hex;
  return shares[shares.length - 1][0];
};

const channels = (hex: string): number[] => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c: readonly number[]): string => `#${c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
export const luma = (hex: string): number => { const [r, g, b] = channels(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };

/**
 * A photographed colour as the game draws it. The photos are of grey January days: stain and paint gain some of their
 * strength back, a grey that is nearly wood goes to brown (not pink), and nothing is darker than a tarred board in
 * daylight. The game's sun lifts a middle tone by about a third and its reds more, so those are set that much deeper.
 */
export function drawnWall(hex: string): string {
  const c = channels(hex), l = luma(hex) * 255, warm = c[0] - c[2];
  // Weathered boards read grey-brown under a grey sky; blue-greys and whites keep their hue.
  const brown = warm > 4 && warm < 45 && l < 170, floor = 56, deep = l < 170 ? 0.74 : l < 200 ? 0.74 + 0.26 * (l - 170) / 30 : 1;
  const drawn = c.map(v => l + (v - l) * (brown ? 1.45 : 1.3));
  // A brown stain's green lies midway between its red and its blue; the photos' magenta cast put it under both.
  if (brown) drawn[1] = Math.max(drawn[1], 0.42 * drawn[0] + 0.58 * drawn[2]);
  const k = Math.max(deep, Math.min(1.8, floor / Math.max(l, 1)));
  return toHex(drawn.map(v => v * k));
}
export const drawnHull = (hex: string): string => {
  const c = channels(hex), l = luma(hex) * 255, lift = l < 44 ? 44 / Math.max(l, 1) : 1;
  return toHex(c.map(v => (l + (v - l) * 1.6) * Math.min(lift, 1.8)));
};

export interface HouseboatDress {
  wall: string; hull: string;
  /** The wall is boarded; else a steel or plastered cabin. */
  boards: boolean;
  /** Window frames and corner boards. */
  frame: string;
  /** The deep board round the roof. */
  fascia: string;
  /** Where the wall colour came from. */
  from: 'photo' | 'shares';
}

const FASCIA_ON_LIGHT = ['#2f5f52', '#39424a', '#2f4f72', '#7a3b30', '#5a4a3c', '#f1eee4'] as const;
const FASCIA_ON_DARK = ['#ece7da', '#3f7a68', '#d9d3c4', '#a9a498', '#8a5a3a', '#4f6f8c'] as const;
const at = <T>(list: readonly T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))];

/** The colours before the game's light is allowed for: as photographed, else by the shares of the boats that were. */
export function houseboatColours(boat: Pick<Houseboat, 'colours'>, kind: HouseboatKind, rnd: (salt: string) => number): Required<HouseboatColours> {
  return { wall: boat.colours?.wall ?? fromShares(WALLS[kind], rnd('wall-share')), hull: boat.colours?.hull ?? fromShares(HULLS, rnd('hull-share')) };
}

export function houseboatDress(boat: Pick<Houseboat, 'colours'>, kind: HouseboatKind, rnd: (salt: string) => number): HouseboatDress {
  const read = boat.colours?.wall, raw = houseboatColours(boat, kind, rnd), wall = drawnWall(raw.wall), light = luma(wall) > 0.6;
  const hull = kind === 'ark' ? at(PONTOONS, rnd('pontoon')) : drawnHull(raw.hull);
  const r = rnd('frame');
  const frame = light ? (r < 0.68 ? '#f6f3ea' : at(['#3b4a52', '#2f5f52', '#7a3b30'], rnd('frame2'))) : r < 0.86 ? '#f3efe4' : at(['#a24a34', '#3f7a68', '#c9a25a'], rnd('frame2'));
  return { wall, hull, boards: kind === 'ark' ? rnd('boards') < 0.9 : kind === 'hullbox' && rnd('boards') < 0.6, frame, fascia: at(light ? FASCIA_ON_LIGHT : FASCIA_ON_DARK, rnd('fascia')), from: read ? 'photo' : 'shares' };
}

/** What shows in a pane: dark water-green glass, or a drawn blind (the last). A row of equal panes read as stickers. */
export const PANE_TONES = ['#3f5563', '#4d687d', '#34454f', '#5b7686', '#c9c5b6'] as const;
export function paneTone(r: number): string { return r < 0.12 ? PANE_TONES[4] : at(PANE_TONES.slice(0, 4), (r - 0.12) / 0.88); }
