// Per-chain shopfronts (lane retail-bays-e, 2026-12-17; David on the Shopfronts gallery's Chains tab: "these could be
// better, not just these 3", "Gall & Gall looks like a shooting gallery"). Until now every chain drew one template: a
// black box frame, a fascia board floating above it with a gap, one big pane over a diorama room. The real fronts
// differ, and every one of them sits inside the building's own piers. Each record below is read off 2-4 of the chain's
// own Amsterdam fronts in the newest data.amsterdam.nl panoramas (CC BY 4.0; cut with
// scripts/retail-ground/front-photos.ts, pano ids in `source`).
//
// `chainPuiParts` turns a record into the pui's parts in one frame shared by the gallery (shopfronts.html, through
// retailChainLook.ts effectiveChainLook's `front`) and tests: x along the front (centred), y up from the pavement,
// z out of the wall face (the wall face is z = 0, the shop is z < 0). The fascia is a board in the top of the pier
// opening whose face is flush with the wall (no gap under it, nothing standing proud of the piers); the frame, door
// leaves and glass stand behind that face; window vinyl sits on the glass's street face. Every interior must stay
// behind CHAIN_GLASS_Z (shopProps/archetypes recipes; retailChainFront.test.ts asserts it for every chain).
//
// The game (retailFront.ts) reads the same record for a chain front: its frame colour, the fascia flush with the
// posts (no cap standing out), the riser height and the window vinyl. `?chainFronts=0` turns both off.
import { RETAIL_CHAINS } from './retailChains.js';

/** A frame member: `slim` aluminium (5 cm), `box` a painted steel/timber box section (8 cm), `timber` a traditional
 *  moulded pui (10 cm with a sill). */
export type FrameProfile = 'slim' | 'box' | 'timber';
/** `flush`: a board in the top of the pier opening, face flush with the wall. `onGlass`: the sign band stands behind the
 *  upper glazing (Primera's blue panel, HEMA's letters behind the glass). `letters`: no board; letters on the wall over
 *  the opening (Bagels & Beans). */
export type FasciaMount = 'flush' | 'onGlass' | 'letters';
/** `sliding`: automatic glass leaves (supermarkets, drugstores). `swing`: one framed door. `recessed`: a swing door set
 *  back in a tiled porch. */
export type DoorKind = 'sliding' | 'swing' | 'recessed';
export type VinylKind = 'poster' | 'band' | 'script' | 'nameStrip' | 'sticker';
export type InteriorLight = 'bright' | 'warm' | 'dim';
export type GoodsRead = 'grocery' | 'drugstore' | 'wine' | 'snack' | 'burger' | 'deli' | 'tobacco' | 'cafe' | 'bikes' | 'variety';

/** One piece of window vinyl: `panes` lists the window panes (0 = nearest the start of the front, door excluded) it is
 *  on, `y0`/`y1` its band in metres over the pavement (clamped to the glass), `cover` its share of the pane's width. */
export type ChainVinyl = {
  kind: VinylKind; hex: string; ink: string; panes: readonly number[]; y0: number; y1: number; cover: number;
  /** `?vinylWords` (note 98e76cf2): the game letters `text` across the sheet in `ink`. Absent, the piece is on record but not
   *  drawn: a sheet without its words or picture is a blank board on the glass (note 650f2ad0, "what are these white decals?"). */
  words?: true;
  /** What it shows: the chain's mark (Kruidvat's ring), a price poster, the word, a sticker tile. */
  mark: 'ring' | 'price' | 'word' | 'tile' | 'photo' | 'plain';
  text?: string;
};

export type ChainFrontStyle = {
  frame: { hex: string; profile: FrameProfile };
  /** Painted or clad piers: the pui's colour covers the building's piers either side, flush (Gall & Gall's black front,
   *  McDonald's dark green cladding); absent, the building's own piers show. */
  cladPiers?: string;
  fascia: { mount: FasciaMount; heightM: number; /** The band behind the glass for `onGlass` (absent: the board colour). */ bandHex?: string };
  glazing: {
    /** Height of the stall riser (m); under 0.15 the glass reads full-height. */
    riserM: number; riserHex?: string;
    /** Window panes across the front, the door excluded. */
    panes: number;
    /** A transom bar at the door head across the windows. */
    transom: boolean;
    /** The transom lights are arched (the traditional white pui of Het Zwarte Fietsenplan). */
    arched?: boolean;
  };
  door: { kind: DoorKind; side: 'start' | 'centre' | 'end'; widthM: number; /** Door leaf colour (absent: the frame). */ hex?: string };
  vinyl: readonly ChainVinyl[];
  interior: { light: InteriorLight; goods: GoodsRead };
  /** What the panoramas showed, and their pano ids (data.amsterdam.nl) and pand ids. */
  notes: string;
  source: { panos: readonly string[]; pands: readonly string[] };
};

const W = '#ffffff';
/** Read 2026-12-17 off the panoramas named in each `source` (contact sheets in /mnt/project-files/retail-bays/chains/). */
export const CHAIN_FRONTS: Readonly<Record<string, ChainFrontStyle>> = {
  ah: {
    frame: { hex: '#3a3d42', profile: 'slim' },
    fascia: { mount: 'flush', heightM: 0.55 },
    glazing: { riserM: 0.12, riserHex: '#3a3d42', panes: 3, transom: false },
    door: { kind: 'sliding', side: 'end', widthM: 1.8 },
    vinyl: [{ kind: 'sticker', hex: '#00a0e2', ink: W, panes: [0], y0: 1.35, y1: 1.75, cover: 0.22, mark: 'tile' }],
    interior: { light: 'bright', goods: 'grocery' },
    notes: 'Anthracite slim aluminium frames, the dark grey board with the light-blue lit wordmark in the top of the opening, glass nearly to the pavement, automatic sliding doors at one end, bright white-lit aisles; the AH tile sticker on the glass (Jordaan).',
    source: { panos: ['recording_2025-07-03_03-29-47_02573', 'b_20250120_0926_Track02_Sphere_00017', 'recording_2025-07-03_03-29-47_02924'], pands: ['0363100012168118', '0363100012168265', '0363100012182858'] },
  },
  kruidvat: {
    frame: { hex: '#c8102e', profile: 'box' },
    fascia: { mount: 'flush', heightM: 0.55 },
    glazing: { riserM: 0.3, riserHex: '#2b2b2d', panes: 3, transom: false },
    door: { kind: 'sliding', side: 'centre', widthM: 1.6 },
    vinyl: [
      { kind: 'poster', hex: '#e30613', ink: W, panes: [0], y0: 0.75, y1: 2.35, cover: 1, mark: 'ring', text: 'Kruidvat' },
      { kind: 'poster', hex: '#e30613', ink: W, panes: [2], y0: 0.75, y1: 2.35, cover: 1, mark: 'photo' },
    ],
    interior: { light: 'bright', goods: 'drugstore' },
    notes: 'Deep red frames and door surrounds; whole panes covered by red posters with the white ring mark or product faces (Kinkerstraat, Kalverstraat), a dark plinth, bright shop behind the uncovered glass.',
    source: { panos: ['recording_2025-06-30_05-16-46_01259', 'recording_2025-06-17_08-04-10_03553', 'recording_2025-07-31_10-53-44_00544', 'recording_2025-06-18_07-44-47_01702'], pands: ['0363100012175221', '0363100012171991', '0363100012237152', '0363100012105914'] },
  },
  etos: {
    frame: { hex: '#45484d', profile: 'slim' },
    fascia: { mount: 'flush', heightM: 0.5 },
    glazing: { riserM: 0.15, riserHex: '#45484d', panes: 3, transom: false },
    door: { kind: 'sliding', side: 'end', widthM: 1.6 },
    vinyl: [{ kind: 'script', hex: W, ink: W, panes: [0], y0: 1.25, y1: 1.7, cover: 0.62, mark: 'word', text: 'Etos' }],
    interior: { light: 'bright', goods: 'drugstore' },
    notes: 'Dark grey slim frames in the building\'s stone or brick piers, the white Etos script on the glass, a bright mostly-white shop with white shelving and a green cross; sliding doors at one end.',
    source: { panos: ['b_20250120_0926_Track01_Sphere_00017', 'recording_2025-07-03_07-31-54_00414', 'recording_2025-07-14_05-25-22_01750'], pands: ['0363100012185594', '0363100012169461', '0363100012169650'] },
  },
  jumbo: {
    frame: { hex: '#2b2b2b', profile: 'slim' },
    fascia: { mount: 'flush', heightM: 0.55 },
    glazing: { riserM: 0.1, riserHex: '#2b2b2b', panes: 3, transom: false },
    door: { kind: 'sliding', side: 'start', widthM: 1.8 },
    vinyl: [{ kind: 'band', hex: '#ffd200', ink: '#1d1d1b', panes: [1], y0: 1.05, y1: 1.3, cover: 1, mark: 'word', text: 'SUPERMARKT', words: true }],
    interior: { light: 'bright', goods: 'grocery' },
    notes: 'Black frames in a dark monumental front (Nieuwezijds), a yellow band lettered across the windows at chest height, yellow flags; bright aisles behind glass to the floor.',
    source: { panos: ['recording_2025-07-03_03-29-47_02508', 'recording_2025-06-16_04-42-37_00912', 'recording_2025-07-03_06-23-16_01921'], pands: ['0363100012178236', '0363100012169023', '0363100012173580'] },
  },
  febo: {
    frame: { hex: '#d9d9d6', profile: 'slim' },
    fascia: { mount: 'flush', heightM: 0.5 },
    glazing: { riserM: 0.06, riserHex: '#8a8c8e', panes: 2, transom: false },
    door: { kind: 'sliding', side: 'centre', widthM: 1.5 },
    vinyl: [],
    interior: { light: 'bright', goods: 'snack' },
    notes: 'Red FEBO letters on a white board over an all-glass front in light aluminium, the lit wall of heated automatiek drawers seen straight through it (Damstraat, Leidsestraat, Nieuwendijk).',
    source: { panos: ['b_20250120_0926_Track02_Sphere_00047', 'recording_2025-06-16_06-42-40_02559', 'b_20241211_0954_Track19_Sphere_00082'], pands: ['0363100012175392', '0363100012179066', '0363100012179883'] },
  },
  gallgall: {
    frame: { hex: '#18181a', profile: 'box' },
    cladPiers: '#18181a',
    fascia: { mount: 'flush', heightM: 0.6 },
    glazing: { riserM: 0.32, riserHex: '#18181a', panes: 4, transom: false },
    door: { kind: 'swing', side: 'start', widthM: 0.95 },
    vinyl: [
      { kind: 'poster', hex: '#d7262e', ink: W, panes: [0], y0: 1.05, y1: 1.75, cover: 0.7, mark: 'price', text: 'ACTIE', words: true },
      { kind: 'sticker', hex: W, ink: '#d7262e', panes: [2], y0: 1.2, y1: 1.5, cover: 0.42, mark: 'price', text: '2e HALVE PRIJS', words: true },
    ],
    interior: { light: 'warm', goods: 'wine' },
    notes: 'The whole ground floor painted black pier to pier, the white "Gall & Gall sinds 1884" on a black board flush in it, tall panes between black mullions on a black plinth, a black door at one end, red and white price posters on the glass, a warmly lit modern shop with wall racks of bottles and stacked cases (Haarlemmerdijk, Utrechtsestraat, Westerstraat).',
    source: { panos: ['recording_2025-06-30_05-16-46_00616', 'recording_2025-07-03_06-23-16_01948', 'recording_2025-06-19_03-28-47_02314'], pands: ['0363100012173862', '0363100012169483', '0363100012178795'] },
  },
  mcdonalds: {
    frame: { hex: '#1f2a26', profile: 'box' },
    cladPiers: '#1f2a26',
    fascia: { mount: 'flush', heightM: 0.55 },
    glazing: { riserM: 0.05, riserHex: '#1f2a26', panes: 2, transom: false },
    door: { kind: 'swing', side: 'end', widthM: 1.1 },
    vinyl: [],
    interior: { light: 'warm', goods: 'burger' },
    notes: 'Dark green-black cladding over the whole ground floor, white letters on it, big panes nearly to the floor in dark frames, a warmly lit seating room behind (Damrak, Kalverstraat).',
    source: { panos: ['recording_2025-07-03_03-29-47_02576', 'TMX7316010203-002628_pano_0000_000376', 'b_20250120_0926_Track02_Sphere_00043'], pands: ['0363100012168114', '0363100012167973', '0363100012168049'] },
  },
  dirk: {
    frame: { hex: '#d7141a', profile: 'box' },
    fascia: { mount: 'flush', heightM: 0.55 },
    glazing: { riserM: 0.12, riserHex: '#2b2d31', panes: 3, transom: false },
    door: { kind: 'sliding', side: 'centre', widthM: 1.8 },
    vinyl: [{ kind: 'poster', hex: W, ink: '#d7141a', panes: [2], y0: 0.9, y1: 1.9, cover: 0.6, mark: 'price', text: 'LAAGSTE PRIJS', words: true }],
    interior: { light: 'bright', goods: 'grocery' },
    notes: 'The red band with white "Dirk van den Broek" flush over the opening, a red-framed glass entrance with sliding doors in the middle, price posters on the glass, a red DIRK flag (Bilderdijkstraat, Kinkerstraat).',
    source: { panos: ['recording_2025-06-18_07-44-47_01675', 'recording_2025-07-31_08-46-40_01984'], pands: ['0363100012140258', '0363100012156286'] },
  },
  hema: {
    frame: { hex: '#8e9398', profile: 'slim' },
    fascia: { mount: 'onGlass', heightM: 0.7, bandHex: '#2a2b2d' },
    glazing: { riserM: 0.08, riserHex: '#5a5e63', panes: 3, transom: true },
    door: { kind: 'sliding', side: 'centre', widthM: 1.8 },
    vinyl: [],
    interior: { light: 'bright', goods: 'variety' },
    notes: 'A full-glass front in light aluminium; the big red HEMA letters stand behind the upper glazing over the dark ceiling void, not on a board; bright sales floor, sliding doors (Kalverstraat, Ferdinand Bolstraat).',
    source: { panos: ['TMX7316010203-002628_pano_0000_000411', 'recording_2025-06-30_05-16-46_00330'], pands: ['0363100012179230', '0363100012093995'] },
  },
  stach: {
    frame: { hex: '#1c1c1c', profile: 'slim' },
    fascia: { mount: 'flush', heightM: 0.42 },
    glazing: { riserM: 0.3, riserHex: '#1c1c1c', panes: 2, transom: false },
    door: { kind: 'swing', side: 'centre', widthM: 1.0 },
    vinyl: [{ kind: 'script', hex: W, ink: W, panes: [1], y0: 1.95, y1: 2.15, cover: 0.4, mark: 'word', text: 'STACH' }],
    interior: { light: 'warm', goods: 'deli' },
    notes: 'Black slim frames in the building\'s white classical piers, tall clear glass onto a warmly lit deli of shelves and a counter, small white STACH on the glass and a narrow black name board (Rokin corner, Van Baerlestraat).',
    source: { panos: ['b_20250120_0926_Track02_Sphere_00205', 'recording_2025-06-16_03-46-32_02136', 'recording_2025-06-16_06-21-55_00363'], pands: ['0363100012168533', '0363100012253746', '0363100012177099'] },
  },
  primera: {
    frame: { hex: '#f2f2ef', profile: 'slim' },
    fascia: { mount: 'onGlass', heightM: 0.6, bandHex: '#1e3c96' },
    glazing: { riserM: 0.15, riserHex: '#e6e6e2', panes: 2, transom: true },
    door: { kind: 'swing', side: 'end', widthM: 1.0 },
    vinyl: [
      { kind: 'sticker', hex: '#ffd200', ink: '#1e3c96', panes: [0], y0: 0.6, y1: 1.35, cover: 0.3, mark: 'plain', text: 'ATM', words: true },
      { kind: 'poster', hex: '#f4f4f2', ink: '#1e3c96', panes: [1], y0: 0.45, y1: 1.05, cover: 0.55, mark: 'tile', text: 'PASFOTO\'S', words: true },
    ],
    interior: { light: 'bright', goods: 'tobacco' },
    notes: 'White aluminium pui, the royal-blue Primera panel standing behind the upper glass, a yellow ATM and PostNL point in the window, stickers and posters on the lower glass, a bright shop of magazines and cards (Nieuwmarkt, Kinkerstraat).',
    source: { panos: ['recording_2025-06-19_03-28-47_04227', 'recording_2025-07-03_06-23-16_00286', 'recording_2025-07-31_08-46-40_00159'], pands: ['0363100012182515', '0363100012172660', '0363100012166619'] },
  },
  'bagels-and-beans': {
    frame: { hex: '#2f3833', profile: 'timber' },
    fascia: { mount: 'letters', heightM: 0.45 },
    glazing: { riserM: 0.5, riserHex: '#2f3833', panes: 3, transom: true },
    door: { kind: 'swing', side: 'end', widthM: 0.95 },
    vinyl: [],
    interior: { light: 'warm', goods: 'cafe' },
    notes: 'A dark green-grey painted timber pui with a panelled riser and transom lights, cream capitals straight on the dark facade above, warm café light, a terrace (Keizersgracht, Ferdinand Bolstraat).',
    source: { panos: ['recording_2025-06-16_03-46-32_00727', 'recording_2025-06-16_06-21-55_00164', 'recording_2025-07-03_08-35-58_00414'], pands: ['0363100012176306', '0363100012249716', '0363100012153066'] },
  },
  'het-zwarte-fietsenplan': {
    frame: { hex: '#f1f0ea', profile: 'timber' },
    fascia: { mount: 'flush', heightM: 0.42 },
    glazing: { riserM: 0.42, riserHex: '#f1f0ea', panes: 2, transom: true, arched: true },
    door: { kind: 'recessed', side: 'end', widthM: 1.0, hex: '#f1f0ea' },
    vinyl: [{ kind: 'nameStrip', hex: '#f6f6f2', ink: '#1c1c1c', panes: [0], y0: 1.9, y1: 2.1, cover: 0.9, mark: 'word', text: 'HET ZWARTE FIETSENPLAN', words: true }],
    interior: { light: 'warm', goods: 'bikes' },
    notes: 'A white-painted traditional timber pui with arched transom lights, dark capitals on the white board and on a white strip across the glass, bikes stood in the window and parked on the pavement in front (Spuistraat, Utrechtsestraat, Ceintuurbaan).',
    source: { panos: ['recording_2025-06-16_06-42-40_02609', 'recording_2025-06-19_03-28-47_01615', 'recording_2025-07-31_08-46-40_00157'], pands: ['0363100012179073', '0363100012179806', '0363100012236373'] },
  },
};

/** The street face of the shop glass in the chain pui frame (m out of the wall face): every interior stays behind it. */
export const CHAIN_GLASS_Z = -0.03;
/** The frame's depth behind the wall face. */
export const CHAIN_FRAME_DEPTH = 0.07;
/** Member widths per profile (m). */
export const FRAME_MEMBER_M: Readonly<Record<FrameProfile, number>> = { slim: 0.05, box: 0.08, timber: 0.1 };
/** Door head over the pavement (m). */
export const CHAIN_DOOR_HEAD_M = 2.3;

let cached: boolean | undefined;
/** `?chainFronts=0` / CHAIN_FRONTS=0: every chain front as before (one template look). Default on. */
export function chainFrontsOn(): boolean {
  const g = globalThis as { __canalRecallChainFronts?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallChainFronts === 'boolean') return g.__canalRecallChainFronts;
  return (cached ??= !(/[?&]chainFronts=0\b/.test(g.location?.search ?? '') || g.process?.env?.CHAIN_FRONTS === '0'));
}

/**
 * Owner note 98e76cf2 (Gall & Gall Van Baerlestraat, 2026-12-18: "flat solid red and white quads in the windows"): a
 * chain's window vinyl was drawn as its colour alone, the poster's words left off. With `?vinylWords` (default on) a
 * vinyl marked `words` letters its text in its ink across it (retailFront.ts, the glass-name letters); `?vinylWords=0` /
 * VINYL_WORDS=0 draws the plain sheets as before.
 */
let vinylCached: boolean | undefined;
export function vinylWordsOn(): boolean {
  const g = globalThis as { __canalRecallVinylWords?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallVinylWords === 'boolean') return g.__canalRecallVinylWords;
  return (vinylCached ??= !(/[?&]vinylWords=0\b/.test(g.location?.search ?? '') || g.process?.env?.VINYL_WORDS === '0'));
}
/** The vinyl's lettering: its words' height on a sheet `h` tall (m), at most this share and this size. */
/** The lettering's size. Only a vinyl marked `words` is lettered (Gall & Gall's price posters, Het Zwarte Fietsenplan's
 *  strip): elsewhere the fascia already names the shop and the letters would cost a goods front its triangle budget. */
export const VINYL_WORD = { share: 0.42, maxM: 0.2, minM: 0.035, padM: 0.04 } as const;

const byWord = new Map<string, string>();
for (const k of Object.keys(CHAIN_FRONTS)) { const c = RETAIL_CHAINS[k]; if (c) byWord.set(c.word.toLowerCase(), k); }
/** A chain blanked to an unlettered window: its word '', the chain front it keeps, and `shop`, the word its room is still chosen by (a sports shop's other windows showed dresses). */
export function blankChain<C extends { word: string; style?: string; shop?: string }>(c: C, template?: string): C { const style = chainFrontKey({ chain: c, ...(template ? { template } : {}) }); return { ...c, word: '', ...(c.word ? { shop: c.word } : {}), ...(style ? { style } : {}) }; }
/** The chain front a game front draws: by its brand key, its chain template (ah, kruidvat, ...) or its chain's word. */
export function chainFrontKey(input: { brand?: string; template?: string; chain?: { word: string; style?: string } }): string | undefined {
  if (input.brand && CHAIN_FRONTS[input.brand]) return input.brand;
  // An unlettered window of a chain's front (its word blanked) keeps the chain's front by `style` (Ekoplaza 18 Dec note).
  if (input.chain?.style && CHAIN_FRONTS[input.chain.style]) return input.chain.style;
  if (input.chain) return byWord.get(input.chain.word.toLowerCase()) ?? (input.template && CHAIN_FRONTS[input.template] ? input.template : undefined);
  return input.template && CHAIN_FRONTS[input.template] ? input.template : undefined;
}
export function chainFrontStyle(key: string | undefined | null, on: boolean = chainFrontsOn()): ChainFrontStyle | undefined {
  return on && key ? CHAIN_FRONTS[key] : undefined;
}

export type PuiPartKind = 'cladding' | 'fascia' | 'sign' | 'band' | 'frame' | 'riser' | 'glass' | 'door' | 'doorGlass' | 'vinyl' | 'arch' | 'reveal' | 'step';
/** One box of the pui (x along, y up, z out of the wall face). `vinyl` carries its piece; `sign` is where the board's
 *  wordmark goes (the fascia texture). */
export type PuiPart = { kind: PuiPartKind; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; hex: string; vinyl?: ChainVinyl };
export type PuiLayout = {
  parts: PuiPart[];
  /** The pier opening (the hole the wall needs): [-hw, hw] x [0, top]. */
  hw: number; top: number;
  /** The glass's head and sill, the door [d0, d1] (x) and the window panes. */
  head: number; sill: number; door: [number, number]; panes: Array<[number, number]>;
  /** The door's recess depth (0 unless `recessed`). */
  recessM: number;
};

/**
 * The pui of `style` in a pier opening of a front `spanM` wide with piers `pierM` wide either side, its top `topM` over
 * the pavement. Pure; the gallery draws each part as a box, the tests read it.
 */
export function chainPuiParts(style: ChainFrontStyle, spanM: number, opts: { pierM?: number; topM?: number; boardHex?: string } = {}): PuiLayout {
  const pierM = opts.pierM ?? 0.24, top = opts.topM ?? 3.2, hw = spanM / 2 - pierM, board = opts.boardHex ?? style.frame.hex;
  const m = FRAME_MEMBER_M[style.frame.profile], fz0 = -CHAIN_FRAME_DEPTH, F = style.frame.hex;
  const parts: PuiPart[] = [];
  const box = (kind: PuiPartKind, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, hex: string, vinyl?: ChainVinyl) => {
    if (x1 - x0 > 1e-4 && y1 - y0 > 1e-4) parts.push({ kind, x0, x1, y0, y1, z0, z1, hex, ...(vinyl ? { vinyl } : {}) });
  };
  if (style.cladPiers) for (const s of [-1, 1]) box('cladding', s < 0 ? -spanM / 2 : hw, s < 0 ? -hw : spanM / 2, 0, top, 0, 0.012, style.cladPiers);
  // The head: a flush board (or the band behind the upper glass, or plain wall for letters) in the top of the opening.
  const fh = style.fascia.heightM, fasciaY0 = top - fh;
  if (style.fascia.mount === 'flush') {
    box('fascia', -hw, hw, fasciaY0, top, -0.05, 0, board);
    box('sign', -hw + 0.18, hw - 0.18, fasciaY0 + 0.05, top - 0.05, 0.002, 0.004, board);
  } else if (style.fascia.mount === 'onGlass') {
    box('band', -hw, hw, fasciaY0, top, -0.12, -0.1, style.fascia.bandHex ?? board);
    box('sign', -hw + 0.18, hw - 0.18, fasciaY0 + 0.06, top - 0.06, -0.098, -0.096, style.fascia.bandHex ?? board);
    box('glass', -hw, hw, fasciaY0, top, CHAIN_GLASS_Z - 0.004, CHAIN_GLASS_Z, '#c8dce8');
  } else {
    // Letters on the wall: the opening stops under them, the wall shows; the sign is the letters' plate on the wall.
    box('sign', -hw + 0.1, hw - 0.1, fasciaY0 + 0.04, top - 0.04, 0.02, 0.03, 'wall');
  }
  const headY = style.fascia.mount === 'letters' ? fasciaY0 : fasciaY0;
  // The head bar right under the board (no gap), the jambs against the piers.
  box('frame', -hw, hw, headY - m, headY, fz0, -0.004, F);
  box('frame', -hw, -hw + m, 0, headY, fz0, -0.004, F);
  box('frame', hw - m, hw, 0, headY, fz0, -0.004, F);
  // The door.
  const dw = Math.min(style.door.widthM, Math.max(0.8, (hw * 2 - 2 * m) * 0.45));
  const d0 = style.door.side === 'start' ? -hw + m : style.door.side === 'end' ? hw - m - dw : -dw / 2, d1 = d0 + dw;
  const recessM = style.door.kind === 'recessed' ? 0.6 : 0;
  const doorHead = Math.min(CHAIN_DOOR_HEAD_M, headY - m - 0.2);
  const sill = Math.max(0.02, style.glazing.riserM);
  // Window runs either side of the door, split into panes by mullions.
  const runs = ([[-hw + m, d0], [d1, hw - m]] as Array<[number, number]>).filter(([a, b]) => b - a > 0.3);
  const total = runs.reduce((t, [a, b]) => t + b - a, 0), panes: Array<[number, number]> = [];
  let left = style.glazing.panes;
  runs.forEach(([a, b], i) => {
    const n = i === runs.length - 1 ? Math.max(1, left) : Math.max(1, Math.round(style.glazing.panes * (b - a) / total));
    left -= n;
    const pw = (b - a) / n;
    for (let k = 0; k < n; k++) panes.push([a + k * pw, a + (k + 1) * pw]);
  });
  // Door jambs (the frame members at the door's sides), its head bar and transom light.
  for (const x of [d0, d1]) if (x > -hw + m + 0.01 && x < hw - m - 0.01) box('frame', x - m / 2, x + m / 2, 0, headY - m, fz0, -0.004, F);
  box('frame', d0, d1, doorHead, doorHead + m, fz0, -0.004, F);
  box('glass', d0, d1, doorHead + m, headY - m, CHAIN_GLASS_Z - 0.004, CHAIN_GLASS_Z, '#c8dce8');
  const dz = -recessM;
  const leafHex = style.door.hex ?? F;
  if (recessM) {
    // The porch: reveals either side and a tiled step, the door at its back.
    box('reveal', d0, d0 + 0.02, 0, doorHead, dz, fz0, '#2c2a28');
    box('reveal', d1 - 0.02, d1, 0, doorHead, dz, fz0, '#2c2a28');
    box('step', d0, d1, 0, 0.03, dz, fz0, '#7a756e');
  }
  if (style.door.kind === 'sliding') {
    // Two glass leaves in slim frames meeting in the middle.
    const mid = (d0 + d1) / 2;
    for (const [a, b] of [[d0 + m / 2, mid], [mid, d1 - m / 2]] as Array<[number, number]>) {
      box('door', a, a + 0.04, 0.02, doorHead, dz - 0.05, dz - 0.03, leafHex); box('door', b - 0.04, b, 0.02, doorHead, dz - 0.05, dz - 0.03, leafHex);
      box('door', a, b, 0.02, 0.1, dz - 0.05, dz - 0.03, leafHex); box('door', a, b, doorHead - 0.06, doorHead, dz - 0.05, dz - 0.03, leafHex);
      box('doorGlass', a + 0.04, b - 0.04, 0.1, doorHead - 0.06, dz - 0.046, dz - 0.042, '#c8dce8');
    }
  } else {
    // One framed leaf: stiles, rails, a kick panel to the riser line, glass above it.
    const a = d0 + m / 2, b = d1 - m / 2, kick = Math.max(0.35, Math.min(0.9, style.glazing.riserM + 0.05)), st = style.frame.profile === 'slim' ? 0.06 : 0.1;
    box('door', a, a + st, 0.02, doorHead, dz - 0.06, dz - 0.02, leafHex); box('door', b - st, b, 0.02, doorHead, dz - 0.06, dz - 0.02, leafHex);
    box('door', a, b, 0.02, kick, dz - 0.06, dz - 0.02, leafHex); box('door', a, b, doorHead - st, doorHead, dz - 0.06, dz - 0.02, leafHex);
    box('doorGlass', a + st, b - st, kick, doorHead - st, dz - 0.045, dz - 0.04, '#c8dce8');
  }
  // Riser and sill under each pane run; mullions between the panes; the glass; transom bars and lights.
  const riserHex = style.glazing.riserHex ?? F;
  for (const [a, b] of runs) {
    if (style.glazing.riserM > 0.03) box('riser', a, b, 0, style.glazing.riserM, -0.05, -0.006, riserHex);
    box('frame', a, b, sill - m * 0.6, sill, fz0, -0.002, F);
  }
  const glassTop = headY - m;
  for (const [i, [a, b]] of panes.entries()) {
    if (i > 0 && Math.abs(panes[i - 1][1] - a) < 1e-6) box('frame', a - m / 2, a + m / 2, sill, glassTop, fz0, -0.004, F);
    box('glass', a, b, sill, glassTop, CHAIN_GLASS_Z - 0.004, CHAIN_GLASS_Z, '#c8dce8');
    if (style.glazing.transom) {
      box('frame', a, b, doorHead, doorHead + m, fz0, -0.004, F);
      if (style.glazing.arched) box('arch', a + m, b - m, doorHead + m, glassTop, fz0 + 0.01, -0.006, F);
    }
  }
  // Window vinyl on the glass's street face.
  for (const v of style.vinyl) for (const pi of v.panes) {
    const p = panes[pi];
    if (!p) continue;
    const [a, b] = p, w = (b - a) * v.cover, c = (a + b) / 2, y0 = Math.max(sill + 0.02, v.y0), y1 = Math.min(glassTop - 0.02, v.y1);
    if (y1 - y0 > 0.05) box('vinyl', c - w / 2, c + w / 2, y0, y1, CHAIN_GLASS_Z, CHAIN_GLASS_Z + 0.003, v.hex, v);
  }
  return { parts, hw, top, head: glassTop, sill, door: [d0, d1], panes, recessM };
}

/** The interior light a chain's room takes in the gallery: an intensity factor and a colour. */
export function chainInteriorLight(light: InteriorLight): { k: number; hex: number } {
  return light === 'bright' ? { k: 1.35, hex: 0xf4f8ff } : light === 'warm' ? { k: 1.1, hex: 0xffe6bc } : { k: 0.7, hex: 0xffd8a0 };
}
