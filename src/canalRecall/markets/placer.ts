/**
 * Market placer (lane markets-20261114): measured market lines → stall and van instances. Pure, deterministic.
 *
 * Input is scripts/data/markets/market-lines.json (scripts/markets/build-lines.ts): per market and per side a KERB
 * line (the edge of the strip the stalls stand on, on the side of the aisle: Albert Cuypstraat's carriageway edge from
 * BGT, Ten Katestraat's measured clear centre aisle), the usable strip depth, and RUNS: stretches of that line, in
 * metres along it, where the strip is unbroken (crossings, side streets, entrances and trees are already cut out).
 *
 * Every stall's front posts stand FRONT_SETBACK_M behind the kerb, so the roof's overhang (STALL.overhang) still ends
 * ROOF_CLEAR_M short of it: the carriageway, bike lane and aisle stay clear and the rider passes.
 */
import { GOODS_KINDS, STALL, VAN, WAGON, WAGON_GOODS_M, goodsPart, type GoodsKind, type MarketPartId } from './stallKit.js';
import { CHANCE_LOOKS } from './marketModels.js';
import { PITCH_PLANS, bakesLikely, emptyAt, mayTrade, ownStandAt, tradeOf, wagonOf, type NamedTrade } from './pitchPlan.js';
import { POFFERTJES_CELL, signsFor } from './stallSigns.js';

export type LngLat = [number, number];
export type Weekday = 'Mo' | 'Tu' | 'We' | 'Th' | 'Fr' | 'Sa' | 'Su';
export const WEEKDAYS: readonly Weekday[] = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export type MarketSide = {
  /** Which side of the street (compass word for captions and reports). */
  side: string;
  /** The aisle-side edge of the stall strip, ordered along the street (lng, lat). */
  kerb: LngLat[];
  /** +1: the aisle lies to the LEFT of the kerb line's direction (stalls stand to its right); -1 the reverse. */
  aisle: 1 | -1;
  /** Usable strip depth behind the kerb (m), the narrowest of the measured stations in the runs. */
  depthM: number;
  /** Unbroken stretches [s0, s1] in metres along `kerb`. */
  runs: [number, number][];
  /** Vans / food trucks at the start of the first run and/or the end of the last. */
  vans?: ('start' | 'end')[];
  /** Absent: canvas stalls. */
  fill?: RowFill;
  /** The city's own pitches where a decision numbers them: [number, metres along the kerb of its middle]. They replace the runs' spacing. */
  pitches?: [number, number][];
};
/** What a row holds besides stalls: sales wagons end to end, or a flea market's bare tables and clothes rails. */
export type RowFill = 'wagon' | 'flea';

export type MarketLine = {
  id: string;
  name: string;
  /** Opening hours per weekday from the Gemeente Amsterdam markets register ([open, close] hours, local); absent: closed. */
  hours: Partial<Record<Weekday, [number, number]>>;
  palette: MarketPaletteId;
  sides: MarketSide[];
};

export type MarketLinesFile = { version: 1; generated?: string; sources: string[]; markets: MarketLine[] };

export type MarketInstance = { part: MarketPartId; lng: number; lat: number; yaw: number; colour: string | null; stall: string; sign?: number; look?: number };
export type PlacedStall = { id: string; market: string; side: string; s: number; goods: GoodsKind | 'van' | 'poffertjes'; roof: RoofKind | null; colour: string; look?: number };

/** Clearance between the roof's front edge and the kerb line (m). */
export const ROOF_CLEAR_M = 0.3;
export const FRONT_SETBACK_M = STALL.overhang + ROOF_CLEAR_M;
/** Gap between neighbouring frames (they nearly touch in the panoramas), and a walk-through every PASSAGE_EVERY stalls. */
export const STALL_GAP_M = 0.3, PASSAGE_M = 1.6, PASSAGE_EVERY = 6;
/** The strip must hold the whole frame behind the setback. */
export const MIN_DEPTH_M = FRONT_SETBACK_M + STALL.depth;

/** Canvas roof on a frame (plain or striped), or a parasol over a table stall (Ten Kate). */
/** `open` / `open-striped` (lane market-stalls-20261120): canvas with open sides and a short valance all round. */
/** `tent` (lane stall-variety-20261223): a pop-up tent over a table. */
/** `flat` (lane tenkatemarkt-20261211): a level white canvas with a header board and black tarps (Ten Kate 2025-07-31). */
export type RoofKind = 'plain' | 'striped' | 'parasol' | 'open' | 'open-striped' | 'flat' | 'tent';
export type RoofSwatch = { hex: string; kind: RoofKind; weight: number };
const ROOF_PART: Readonly<Record<RoofKind, MarketPartId>> = { plain: 'roof-plain', striped: 'roof-striped', parasol: 'roof-parasol', open: 'roof-open', 'open-striped': 'roof-open-striped', flat: 'roof-flat', tent: 'roof-tent' };
/**
 * Per-market extras (lane tenkatemarkt-20261211): the share of stalls with the trader's crates and bin beside the counter,
 * the share with a feather flag at the aisle end, and the flags' tones. Absent: none (every other market unchanged).
 */
export type MarketExtras = { crates: number; flags: number; flagTones: readonly string[] };
/** Share of the stalls whose trade can be sold from a sales trailer that are one, and the trailers' paints. */
export type TrailerMix = { share: number; tones: readonly string[] };
export type MarketPaletteId = 'cuyp' | 'tenkate' | 'dapper' | 'jordaan' | 'noorder' | 'linden' | 'plein' | 'komplein' | 'buiksloot' | 'waterloo' | 'nieuwmarkt' | 'pek' | 'spui' | 'haarlem' | 'eesteren' | 'kraai' | 'amstel' | 'zijl' | 'reiger' | 'osdorp' | 'weesp';
/** A sales wagon's paint and what it sells. */
export type WagonLook = { hex: string; goods: GoodsKind };
/** The wagons on any square whose own were never read off a photo: fish in blue, cheese in yellow, the grill in red. */
const WAGONS: readonly WagonLook[] = [{ hex: '#e9ebe8', goods: 'fish' }, { hex: '#efc33a', goods: 'cheese' }, { hex: '#c8322b', goods: 'snacks' }, { hex: '#2f5e9e', goods: 'fish' }];
/**
 * Canvas tones and goods mix per market. Cuyp (2020-01-06, 2021-04-23, 2022-03-21 captures): mostly white and off-white
 * canvas (some 85 % in the 2020 and 2022 rows), the odd red or red-and-white, blue, yellow (the "kleinvakman" stall) or
 * green-striped awning. Ten Kate (2024-12-11, 2025-07-31): mostly lime- and dark-green market parasols over
 * produce tables, some white parasols and white canvas frames, the odd green- or red-striped awning.
 */
export const MARKET_PALETTES: Readonly<Record<MarketPaletteId, { roofs: readonly RoofSwatch[]; goods: Readonly<Partial<Record<GoodsKind, number>>>; vans: readonly string[]; extras?: MarketExtras; wagons?: readonly WagonLook[]; trailers?: TrailerMix }>> = {
  cuyp: {
    roofs: [
      // Open-backed since 2026-12-22: the 2020-2022 rows show the shop fronts through the frames, and closed back sheets
      // read as a wall of blank boards from the pavement. A few keep their sheets.
      { hex: '#f4f1e8', kind: 'open', weight: 44 }, { hex: '#e6dfcd', kind: 'open', weight: 14 }, { hex: '#efede6', kind: 'plain', weight: 5 },
      { hex: '#c0392f', kind: 'open-striped', weight: 10 }, { hex: '#b8322a', kind: 'open', weight: 6 }, { hex: '#2f5e9e', kind: 'open-striped', weight: 6 },
      { hex: '#ecc22e', kind: 'open', weight: 5 }, { hex: '#3d8a4a', kind: 'open-striped', weight: 6 }, { hex: '#3d6b9e', kind: 'open', weight: 4 }, { hex: '#c8322b', kind: 'tent', weight: 4 }, { hex: '#26282c', kind: 'tent', weight: 4 }, { hex: '#e8862e', kind: 'tent', weight: 4 }, { hex: '#e8862e', kind: 'open', weight: 4 }, { hex: '#5d4a86', kind: 'open', weight: 3 }, { hex: '#c8322b', kind: 'plain', weight: 2 } ],
    goods: { produce: 30, fabric: 12, rack: 11, general: 13, fish: 7, cheese: 6, flowers: 7, bolts: 5, plants: 3, snacks: 4, bread: 4, nuts: 5, olives: 5, waffles: 4, juice: 5, spices: 4, care: 7, socks: 6, phones: 7, sausage: 3, hotfood: 6, wool: 2, bags: 5, jewels: 5, coffee: 1 },
    trailers: { share: 0.4, tones: ['#a9d8c8', '#c8322b', '#f1ece0', '#26282c', '#e9a53a', '#c22a30'] }, vans: ['#e8e8e4', '#e8e8e4', '#7a5636', '#b8322a'],
    // Navy and red trade flags leaning out over the aisle (2021-04-23).
    extras: { crates: 0.35, flags: 0.04, flagTones: ['#24365c', '#24365c', '#b8322a', '#1f2326'] },
  },
  // Lane tenkatemarkt-20261211 (2024-12-11 Kinkerstraat end, 2025-07-31 Bellamystraat end): the white frames have a level
  // canvas with a header board and black tarps down the back and ends (`flat`, not the Cuyp's sloped plain canvas with
  // its sheets); one frame carries a green-and-white striped canvas. Most traders stack bright green crates and a green
  // bin by the counter; the fish stall flies a black feather flag.
  tenkate: {
    roofs: [
      { hex: '#93b83e', kind: 'parasol', weight: 32 }, { hex: '#2f6b3a', kind: 'parasol', weight: 18 }, { hex: '#ebe8df', kind: 'parasol', weight: 10 },
      { hex: '#ebe8df', kind: 'flat', weight: 8 }, { hex: '#f4f1e8', kind: 'open', weight: 14 }, { hex: '#3f8a45', kind: 'open-striped', weight: 10 },
      { hex: '#c0392f', kind: 'open-striped', weight: 5 },
    ],
    goods: { produce: 30, fish: 9, flowers: 10, fabric: 7, general: 10, cheese: 6, bread: 6, nuts: 5, olives: 5, juice: 4, spices: 3, care: 4, socks: 4, phones: 4, hotfood: 5, waffles: 2, rack: 4, coffee: 2, snacks: 3 },
    trailers: { share: 0.3, tones: ['#f1ece0', '#2f6b3a', '#e2c22e'] }, vans: ['#e8e8e4', '#e2c22e'],
    extras: { crates: 0.55, flags: 0.12, flagTones: ['#1f2326', '#1f2326', '#2b4f8a', '#b8322a'] },
  },
  // Lane market-stalls-20261120. Dapper (2022-06-13, 2024-09-17, 2025-09-26 captures): white and off-white canvas as on
  // the Cuyp, the odd red-and-white or red awning; clothes rails and produce lead, then household goods.
  dapper: {
    // Open-sided canvas (the 2022-06-13 and 2025-09-26 rows show tarps over open racks, no side sheets).
    roofs: [
      { hex: '#efede6', kind: 'open', weight: 56 }, { hex: '#dcd7c9', kind: 'open', weight: 18 }, { hex: '#c4c7c6', kind: 'open', weight: 12 },
      { hex: '#c0392f', kind: 'open-striped', weight: 5 }, { hex: '#b8322a', kind: 'open', weight: 4 }, { hex: '#3d7a45', kind: 'open-striped', weight: 3 },
      { hex: '#2f5e9e', kind: 'open', weight: 2 }, { hex: '#c8322b', kind: 'tent', weight: 4 }, { hex: '#2f62b0', kind: 'tent', weight: 3 }, { hex: '#efede6', kind: 'tent', weight: 5 } ],
    // Clothes rails lead (2022-06-13 13:32: dresses on rails, a red-skirted table), then produce and household goods.
    goods: { produce: 20, fabric: 12, general: 13, fish: 4, cheese: 4, flowers: 5, rack: 26, bolts: 7, socks: 7, care: 7, phones: 6, bags: 6, jewels: 4, spices: 4, olives: 4, nuts: 4, bread: 4, hotfood: 4, snacks: 3, wool: 3, waffles: 1, juice: 2 },
    trailers: { share: 0.35, tones: ['#c8322b', '#f1ece0', '#f0c22c'] }, vans: ['#e8e8e4', '#e8e8e4', '#d9d9d4'],
  },
  // Westerstraat Monday (2019-05-13): one white canvas tunnel on the median; textiles (the lapjes) and clothes rails.
  jordaan: {
    roofs: [{ hex: '#efede6', kind: 'open', weight: 70 }, { hex: '#e2ded2', kind: 'open', weight: 20 }, { hex: '#c4c7c6', kind: 'open', weight: 10 }],
    goods: { produce: 3, fabric: 14, general: 9, flowers: 4, rack: 26, bolts: 34, wool: 13, socks: 6, bags: 6, jewels: 7, bread: 2, cheese: 2, coffee: 1 },
    vans: ['#e8e8e4'],
  },
  // Noordermarkt Monday (2019-05-13): beige and white canvas, the odd parasol; textiles, brocante and household goods.
  noorder: {
    roofs: [
      { hex: '#dccba6', kind: 'open', weight: 35 }, { hex: '#f4f1e8', kind: 'open', weight: 35 }, { hex: '#c9b38c', kind: 'plain', weight: 12 },
      { hex: '#e7e2d6', kind: 'parasol', weight: 10 }, { hex: '#d9895c', kind: 'open', weight: 8 }, { hex: '#dccba6', kind: 'tent', weight: 6 } ],
    goods: { produce: 10, fabric: 24, general: 16, cheese: 5, flowers: 4, flea: 20, rack: 12, jewels: 10, books: 7, bread: 7, olives: 4, bolts: 6, coffee: 2, wool: 4 },
    vans: ['#e8e8e4', '#d9d9d4'],
  },
  // Lindengracht Saturday (no market-hours capture; the general-goods Saturday mix of the register): white canvas.
  linden: {
    roofs: [{ hex: '#f4f1e8', kind: 'open', weight: 60 }, { hex: '#e6dfcd', kind: 'open', weight: 18 }, { hex: '#c0392f', kind: 'open-striped', weight: 9 }, { hex: '#3d8a4a', kind: 'open-striped', weight: 7 }, { hex: '#efede6', kind: 'plain', weight: 6 }],
    goods: { produce: 23, fabric: 12, general: 9, fish: 8, cheese: 10, flowers: 9, bread: 7, nuts: 6, olives: 6, sausage: 5, plants: 5, rack: 6, spices: 4, hotfood: 4, waffles: 4, socks: 4, wool: 3, jewels: 3, coffee: 2, snacks: 2 },
    trailers: { share: 0.35, tones: ['#f1ece0', '#c8322b', '#2f5e9e'] }, vans: ['#e8e8e4'],
  },
  // The markets on the squares (lane square-markets-20261222), rows traced on the aerials (tracedRows.ts), looks from the
  // market-day panoramas named in traced-rows.json. All of them mostly white canvas on standard frames.
  // Plein '40-'45 (2024-09-20): produce first, then clothes, cloth and household goods.
  plein: {
    roofs: [{ hex: '#f1efe8', kind: 'open', weight: 62 }, { hex: '#e2ded2', kind: 'open', weight: 20 }, { hex: '#efede6', kind: 'plain', weight: 8 }, { hex: '#c0392f', kind: 'open-striped', weight: 5 }, { hex: '#3d6b9e', kind: 'open', weight: 5 }],
    goods: { produce: 25, rack: 18, fabric: 13, bolts: 7, general: 13, fish: 4, cheese: 4, flowers: 4, care: 8, socks: 7, phones: 6, bags: 6, spices: 5, olives: 5, nuts: 4, bread: 5, hotfood: 3, snacks: 3, wool: 3, jewels: 3 },
    trailers: { share: 0.3, tones: ['#f1ece0', '#c8322b'] }, vans: ['#e8e8e4'], wagons: WAGONS, extras: { crates: 0.35, flags: 0, flagTones: [] },
  },
  // Anton de Komplein (the 2022 and 2025 flights).
  komplein: {
    roofs: [{ hex: '#f1efe8', kind: 'open', weight: 66 }, { hex: '#dcd9d0', kind: 'open', weight: 20 }, { hex: '#efede6', kind: 'plain', weight: 8 }, { hex: '#3d6b9e', kind: 'open', weight: 6 }],
    goods: { produce: 24, rack: 18, fabric: 13, bolts: 8, general: 11, fish: 5, snacks: 4, flowers: 2, hotfood: 8, care: 8, jewels: 6, bags: 5, socks: 5, phones: 6, spices: 5, juice: 4 },
    trailers: { share: 0.3, tones: ['#f1ece0', '#f0c22c', '#2f8f7a'] }, vans: ['#e8e8e4'], wagons: WAGONS, extras: { crates: 0.3, flags: 0, flagTones: [] },
  },
  // Buikslotermeerplein: white canvas over clothes, and a yellow and red wagon with chickens on the spit.
  buiksloot: {
    roofs: [{ hex: '#f1efe8', kind: 'open', weight: 72 }, { hex: '#dcd9d0', kind: 'open', weight: 20 }, { hex: '#c0392f', kind: 'open-striped', weight: 8 }],
    goods: { rack: 24, fabric: 14, general: 13, produce: 14, flowers: 8, cheese: 6, fish: 4, bolts: 3, socks: 8, bags: 6, care: 5, nuts: 4, bread: 4, wool: 3 },
    vans: ['#e8e8e4'], wagons: [{ hex: '#f0c22c', goods: 'snacks' }],
  },
  // Waterlooplein: second-hand clothes on standing rails, tables of boxes and bric-a-brac, no canvas on most rows.
  waterloo: {
    roofs: [{ hex: '#e9e5da', kind: 'open', weight: 60 }, { hex: '#c9c4b6', kind: 'open', weight: 25 }, { hex: '#4d6b5a', kind: 'open', weight: 15 }],
    goods: { flea: 40, rails: 30, books: 10, general: 9, jewels: 9, bags: 4, rack: 5 },
    vans: ['#e8e8e4'],
  },
  // Nieuwmarkt: the long fruit wagon with its red trim, white tents beside it.
  nieuwmarkt: {
    roofs: [{ hex: '#f4f1e8', kind: 'open', weight: 80 }, { hex: '#e6dfcd', kind: 'open', weight: 20 }],
    goods: { produce: 22, cheese: 14, flowers: 12, bread: 14, olives: 10, nuts: 8, fish: 6, general: 5, jewels: 6, plants: 5 },
    vans: ['#e8e8e4'], wagons: [{ hex: '#b8322a', goods: 'produce' }, { hex: '#b8322a', goods: 'produce' }, { hex: '#e9ebe8', goods: 'fish' }],
  },
  // Van der Pekstraat (2023 flight): two rows of white canvas on the central strip.
  pek: {
    roofs: [{ hex: '#f1efe8', kind: 'open', weight: 70 }, { hex: '#e2ded2', kind: 'open', weight: 22 }, { hex: '#3d8a4a', kind: 'open-striped', weight: 8 }],
    goods: { produce: 24, rack: 15, general: 12, fabric: 12, flowers: 8, cheese: 6, fish: 5, snacks: 3, socks: 6, care: 6, bread: 5, nuts: 4, phones: 4, bags: 4, olives: 4, hotfood: 4, wool: 2 },
    trailers: { share: 0.35, tones: ['#f1ece0', '#3d8a4a'] }, vans: ['#e8e8e4'], wagons: WAGONS,
  },
  // Spui on Friday (2023 flight): four unbroken white rows, books and nothing else.
  spui: { roofs: [{ hex: '#f1efe8', kind: 'open', weight: 85 }, { hex: '#e2ded2', kind: 'open', weight: 15 }], goods: { books: 1 }, vans: ['#e8e8e4'] },
  // Haarlemmerplein (2024 and 2026 flights): white canvas round the fountain, food wagons, a yellow awning.
  haarlem: {
    roofs: [{ hex: '#f1efe8', kind: 'open', weight: 85 }, { hex: '#ecc22e', kind: 'open', weight: 15 }],
    goods: { produce: 26, cheese: 13, flowers: 12, plants: 7, bread: 14, olives: 8, nuts: 6, sausage: 7, general: 3, wool: 4, coffee: 4, spices: 4, fish: 4, juice: 3 },
    vans: ['#e8e8e4'], wagons: [{ hex: '#e3b93c', goods: 'cheese' }, { hex: '#e9ebe8', goods: 'fish' }, { hex: '#d9dcd6', goods: 'snacks' }],
  },
  // Van Eesterenlaan: one long white row, a blue fish wagon and purple parasols (market-day panoramas, 2026 flight).
  eesteren: {
    roofs: [{ hex: '#f1efe8', kind: 'open', weight: 84 }, { hex: '#7a5f9e', kind: 'open', weight: 8 }, { hex: '#e2ded2', kind: 'open', weight: 8 }],
    goods: { produce: 26, cheese: 12, flowers: 12, general: 8, fabric: 12, rack: 8, fish: 4, bread: 9, nuts: 8, olives: 5, socks: 5, plants: 3 },
    vans: ['#e8e8e4'], wagons: [{ hex: '#2f5e9e', goods: 'fish' }, { hex: '#e9ebe8', goods: 'cheese' }, { hex: '#5d4a7e', goods: 'snacks' }],
  },
  // Amstelveld on Monday (2022 flight): the plant market, white canvas with pots set out before it.
  amstel: { roofs: [{ hex: '#f1efe8', kind: 'open', weight: 90 }, { hex: '#efe0a8', kind: 'open', weight: 10 }], goods: { plants: 72, flowers: 28 }, vans: ['#e8e8e4'] },
  // Lambertus Zijlplein on Monday (2022 flight): two long white rows back to back with the vans between them.
  zijl: {
    roofs: [{ hex: '#f1efe8', kind: 'open', weight: 88 }, { hex: '#e2ded2', kind: 'open', weight: 12 }],
    goods: { produce: 24, rack: 18, fabric: 13, bolts: 7, general: 12, fish: 4, cheese: 4, flowers: 4, care: 7, socks: 7, bags: 5, phones: 4, nuts: 4, bread: 4, spices: 3, wool: 2 },
    vans: ['#e8e8e4'], wagons: [{ hex: '#e6d3cf', goods: 'snacks' }],
  },
  // Reigersbos on Wednesday (2024 and 2026 flights): white canvas all through the shopping street, a little sand and blue.
  reiger: {
    roofs: [{ hex: '#f1efe8', kind: 'open', weight: 86 }, { hex: '#e4d9b4', kind: 'open', weight: 9 }, { hex: '#2f62b0', kind: 'open', weight: 5 }],
    goods: { rack: 20, fabric: 13, bolts: 6, general: 15, produce: 18, fish: 5, cheese: 3, flowers: 4, care: 8, socks: 7, bags: 6, phones: 6, jewels: 5, hotfood: 5, spices: 4, bread: 3, snacks: 2 },
    trailers: { share: 0.3, tones: ['#f1ece0', '#e9a53a'] }, vans: ['#e8e8e4'], wagons: [{ hex: '#f1efe8', goods: 'fish' }, { hex: '#efe9dc', goods: 'snacks' }],
  },
  // Tussen Meer on Tuesday (2025-09-09 panoramas): one long white row along the arcade, blue and maroon cloths at its back.
  osdorp: {
    roofs: [{ hex: '#f1efe8', kind: 'open', weight: 94 }, { hex: '#2f62b0', kind: 'open', weight: 6 }],
    goods: { rack: 20, fabric: 14, bolts: 7, general: 14, produce: 16, cheese: 6, fish: 5, flowers: 5, care: 6, socks: 7, bags: 5, phones: 4, bread: 4, nuts: 4, olives: 4 },
    vans: ['#e8e8e4'],
  },
  // Weesp, Nieuwstad on Tuesday (2018-08-14 panoramas): white clothes stalls, a white fish wagon before the church.
  weesp: { roofs: [{ hex: '#f1efe8', kind: 'open', weight: 100 }], goods: { rack: 40, fabric: 20, general: 15, socks: 15, cheese: 10 }, vans: ['#e8e8e4'], wagons: [{ hex: '#f1efe8', goods: 'fish' }] },
  // Kraaiennest beside the metro (2023 flight): white canvas, blue and grey tarps.
  kraai: {
    roofs: [{ hex: '#f1efe8', kind: 'open', weight: 74 }, { hex: '#2f62b0', kind: 'open', weight: 12 }, { hex: '#c4c7c6', kind: 'open', weight: 14 }],
    goods: { produce: 24, rack: 17, fabric: 13, general: 11, bolts: 7, fish: 5, snacks: 4, hotfood: 8, care: 7, phones: 5, bags: 5, jewels: 4, juice: 4, spices: 5 },
    vans: ['#e8e8e4'], wagons: [{ hex: '#9aa3a8', goods: 'fish' }, { hex: '#2f5e9e', goods: 'snacks' }],
  },
};

/** Paint of a named trade's wagon where the market's own list has none for it. */
const WAGON_TONES: Readonly<Partial<Record<GoodsKind, string>>> = { bread: '#8a5a2c', sausage: '#c8322b', olives: '#e7c23a', nuts: '#2b2724' };

/** Trades that are also sold from a trailer with an awning (2021-04-23: grill, fish, fries, stroopwafels, nuts, coffee). */
const TRAILER_TRADES: ReadonlySet<GoodsKind> = new Set(['fish', 'snacks', 'hotfood', 'waffles', 'nuts', 'juice', 'sausage', 'olives']);
/** A trade is this much less likely with another stall of it within SEEN_TOGETHER_M: across the aisle, one row over. */
export const SEEN_TOGETHER_M = 13;
const SAME_IN_VIEW = 0.25;
/** Trades that set goods on the ground before the counter: no chalk board there. */
const GROUND_BEFORE: ReadonlySet<GoodsKind> = new Set(['flowers', 'plants', 'bags', 'flea', 'coffee', 'rails']);
export const CHALK_SHARE = 0.3;

/** Cloths over the counters' fronts. */
const COUNTER_CLOTHS = ['#3f5a49', '#b33a32', '#2b4f7c', '#e9e2d0', '#2f7a45', '#d9a433', '#4a3f5e'] as const;
/** The cloths the close-up goods bring themselves, by look, so a counter keeps its colour as the rider nears it. */
const OWN_CLOTH: Readonly<Partial<Record<GoodsKind, readonly (string | null)[]>>> = {
  bread: ['#5a4030'], nuts: ['#26242a'], olives: ['#2f4a35'], waffles: ['#c22a30', '#d8437a'], phones: ['#d84a86'], sausage: ['#f1ead8'], hotfood: ['#26282c'], wool: ['#efc33a'],
  produce: [null, '#2f6b3a'], fish: [null, '#1f5a94', '#2c86a8'], cheese: [null, '#24365c'], general: [null, '#d9a433', '#2f7fd0', '#e07a2c'], books: [null, '#5a1f28'],
};
/** Trades with goods hung along the canvas edge: lamps or bulbs above them, no bunting or lanterns in front. */
const HANGS: ReadonlySet<GoodsKind> = new Set(['fabric', 'rack', 'bags', 'jewels', 'phones', 'socks', 'sausage', 'general', 'books']);
/** Share of stalls with a lettered trade board (stallSigns.ts). */
export const SIGN_SHARE = 0.62;
const CART_TONES = ['#2f6b3a', '#c22a30', '#25304a', '#e9a53a'] as const;
const SKIRTS = ['#a8322c', '#23324d', '#2a2a2c', '#8a2f3c', '#3a4f6b'] as const;

export function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
function weighted<T>(items: readonly T[], weight: (t: T) => number, u: number): T {
  const total = items.reduce((a, t) => a + weight(t), 0);
  let x = u * total;
  for (const t of items) { x -= weight(t); if (x < 0) return t; }
  return items[items.length - 1];
}

const RAD = Math.PI / 180;
const KX = (lat: number): number => 111320 * Math.cos(lat * RAD), KY = 110540;

/** A polyline in local metres (east, north) about its first point, with cumulative lengths. */
export function localLine(line: readonly LngLat[]): { pts: [number, number][]; cum: number[]; lng0: number; lat0: number } {
  const [lng0, lat0] = line[0], kx = KX(lat0);
  const pts = line.map(([x, y]) => [(x - lng0) * kx, (y - lat0) * KY] as [number, number]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, lng0, lat0 };
}

/** Point and unit tangent at arc length s (clamped). */
export function pointAt(l: ReturnType<typeof localLine>, s: number): { x: number; y: number; tx: number; ty: number } {
  const { pts, cum } = l;
  let i = 1;
  while (i < pts.length - 1 && cum[i] < s) i++;
  const a = pts[i - 1], b = pts[i], seg = cum[i] - cum[i - 1] || 1, t = Math.min(1, Math.max(0, (s - cum[i - 1]) / seg));
  const tx = (b[0] - a[0]) / seg, ty = (b[1] - a[1]) / seg;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, tx, ty };
}

/** Metres along the line of its point nearest `p`. */
export function nearestS(l: ReturnType<typeof localLine>, p: LngLat): number {
  const x = (p[0] - l.lng0) * KX(l.lat0), y = (p[1] - l.lat0) * KY;
  let best = Infinity, at = 0;
  for (let i = 1; i < l.pts.length; i++) {
    const [ax, ay] = l.pts[i - 1], dx = l.pts[i][0] - ax, dy = l.pts[i][1] - ay, len2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2)), d = Math.hypot(ax + t * dx - x, ay + t * dy - y);
    if (d < best) { best = d; at = l.cum[i - 1] + t * Math.sqrt(len2); }
  }
  return at;
}

/** Stall centres (s along the run) for a run [s0, s1]: frames STALL_GAP_M apart with a passage every PASSAGE_EVERY. */
export function stallSlots(s0: number, s1: number, reserveStart = 0, reserveEnd = 0): number[] {
  const a = s0 + reserveStart, b = s1 - reserveEnd, len = b - a, pitch = STALL.length + STALL_GAP_M;
  if (len < STALL.length) return [];
  // Count the stalls that fit with the passages, then centre the slack.
  let n = 0, used: number = STALL.length;
  while (true) {
    const next = used + pitch + ((n + 1) % PASSAGE_EVERY === 0 ? PASSAGE_M : 0);
    if (next > len) break;
    used = next; n++;
  }
  const out: number[] = [];
  let s = a + (len - used) / 2 + STALL.length / 2;
  for (let k = 0; k <= n; k++) {
    out.push(s);
    s += pitch + ((k + 1) % PASSAGE_EVERY === 0 ? PASSAGE_M : 0);
  }
  return out;
}

/** Wagon centres along a run: as many as fit, WAGON_GAP_M apart, the slack shared at the ends. */
export const WAGON_GAP_M = 0.5;
export function wagonSlots(s0: number, s1: number): number[] {
  const pitch = WAGON.length + WAGON_GAP_M, n = Math.floor((s1 - s0 + WAGON_GAP_M) / pitch), first = s0 + (s1 - s0 - (n * pitch - WAGON_GAP_M)) / 2 + WAGON.length / 2;
  return Array.from({ length: Math.max(0, n) }, (_, k) => first + k * pitch);
}

/** Pitches closer than a frame and its gap: every other stall stands this much back, so that two canvases never share a plane. */
const STAGGER_M = 0.05;
/** Room a van takes at a run end (its length plus a gap to the first stall). */
export const VAN_SLOT_M = VAN.length + 0.8;

type Choice = { roof: RoofSwatch; goods: GoodsKind; look: number };
/** What the city's decision asks of a pitch: its named trade, the trades it may hold, the trade standing after it. */
type Rule = { named: NamedTrade | null; may: (g: GoodsKind) => number; barred: (g: GoodsKind) => readonly number[]; next: GoodsKind | 'poffertjes' | null; own: boolean };
/** On an unnamed baking pitch a trade that bakes is this much likelier: the pitch has the power point for it. */
const BAKES_MORE = 6;
type Seen = { lng: number; lat: number; goods: GoodsKind; look: number; hex: string };
/**
 * What the next stall sells and how it looks. Never its neighbour's trade while the market has another, seldom one that
 * already stands within SEEN_TOGETHER_M; a trade that must repeat takes the look and the canvas used least nearby. A
 * coloured canvas never hangs beside its own colour; white ones do, as on the streets.
 */
function chooseStall(P: (typeof MARKET_PALETTES)[MarketPaletteId], id: string, at: { lng: number; lat: number }, prev: Choice | null, seen: readonly Seen[], canvas: boolean, rule: Rule | null = null): Choice {
  const kx = KX(at.lat), near = seen.filter(x => Math.hypot((x.lng - at.lng) * kx, (x.lat - at.lat) * KY) < SEEN_TOGETHER_M);
  // Under canvas the second-hand clothes hang on the stall's own rails: `rack`, not the free-standing `rails`.
  const own = (g: GoodsKind): number => !canvas ? P.goods[g] ?? 0 : g === 'rails' ? 0 : (P.goods[g] ?? 0) + (g === 'rack' ? P.goods.rails ?? 0 : 0);
  const named = rule?.named && rule.named.goods !== 'poffertjes' ? rule.named.goods : null, share = (g: GoodsKind): number => named ? +(g === named) : own(g) * (rule ? rule.may(g) : 1);
  const trades = GOODS_KINDS.filter(g => share(g) > 0);
  const weight = (g: GoodsKind): number => (g === prev?.goods || g === rule?.next) && trades.length > 1 ? 0 : share(g) * (near.some(x => x.goods === g) ? SAME_IN_VIEW : 1);
  const goods = weighted(trades, weight, hash01(`${id}:goods`));
  const looks = CHANCE_LOOKS[goods], used = Array.from({ length: looks }, (_, k) => near.filter(x => x.goods === goods && x.look === k).length + (prev?.goods === goods && prev.look === k ? 9 : 0));
  const barred = rule?.barred(goods) ?? [], least = Math.min(...used.filter((_, k) => !barred.includes(k)));
  const free = used.flatMap((n, k) => n === least && !barred.includes(k) ? [k] : []), look = rule?.named?.look ?? free[Math.floor(hash01(`${id}:look`) * free.length)];
  const colourful = (r: RoofSwatch): boolean => { const n = parseInt(r.hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; return Math.max(...c) - Math.min(...c) > 60 || Math.max(...c) < 100; };
  const roofs = P.roofs.filter(r => r.kind === 'parasol' || !colourful(r) || r.hex !== prev?.roof.hex);
  return { goods, look, roof: weighted(roofs, r => r.weight, hash01(id)) };
}

/**
 * Lay out one market: per side and run, stalls along the kerb, each facing the aisle; vans at the requested run ends.
 * Returns the draw instances (frame + roof + goods per stall, one per van) and a record per stall for reports.
 */
export function placeMarket(m: MarketLine, state: MarketState = 'open'): { instances: MarketInstance[]; stalls: PlacedStall[] } {
  const P = MARKET_PALETTES[m.palette], instances: MarketInstance[] = [], stalls: PlacedStall[] = [];
  if (state === 'closed') return { instances, stalls };
  const seen: Seen[] = [];
  for (const side of m.sides) {
    if (side.depthM < MIN_DEPTH_M || side.kerb.length < 2) continue;
    const line = localLine(side.kerb), kx = KX(line.lat0);
    const toLngLat = (x: number, y: number): LngLat => [line.lng0 + x / kx, line.lat0 + y / KY];
    /** Local frame at s: origin `off` metres behind the kerb (away from the aisle); yaw turns the model's +y to the aisle. */
    const frameAt = (s: number, off: number) => {
      const p = pointAt(line, s), nx = -p.ty * side.aisle, ny = p.tx * side.aisle; // unit normal toward the aisle
      const [lng, lat] = toLngLat(p.x - nx * off, p.y - ny * off);
      const bearing = Math.atan2(nx, ny); // compass bearing (rad) of the aisle direction
      return { lng, lat, yaw: -bearing };
    };
    const plan = PITCH_PLANS[m.id];
    let prev: Choice | null = null;
    const placeWagon = (s: number): void => {
      const id = `${m.id}/${side.side}/wagon@${s.toFixed(1)}`, look = (P.wagons ?? WAGONS)[Math.floor(hash01(id) * (P.wagons ?? WAGONS).length)], f = frameAt(s, FRONT_SETBACK_M), words = signsFor(look.goods, 0);
      instances.push({ ...f, part: 'wagon', colour: look.hex, stall: id }, { ...f, part: 'sign-top', colour: null, sign: words[Math.floor(hash01(`${id}:words`) * words.length)], stall: id });
      // The counter is nearly two stalls long.
      for (const d of [-1, 1]) instances.push({ ...frameAt(s + d * WAGON_GOODS_M, FRONT_SETBACK_M), part: goodsPart(look.goods), colour: null, stall: id });
      stalls.push({ id, market: m.id, side: side.side, s, goods: look.goods, roof: null, colour: look.hex });
    };
    /** One long wagon over the pitches let together, selling what the decision names for them. */
    const placeNamedWagon = (s: number, id: string, t: NamedTrade & { goods: GoodsKind }): Choice => {
      const own = P.wagons ?? WAGONS, look = t.look ?? 0, f = frameAt(s, FRONT_SETBACK_M), paint = own.find(w => w.goods === t.goods)?.hex ?? WAGON_TONES[t.goods] ?? own[Math.floor(hash01(id) * own.length)].hex, words = signsFor(t.goods, look);
      instances.push({ ...f, part: 'wagon', colour: paint, stall: id }, { ...f, part: 'sign-top', colour: null, sign: t.sign ?? words[Math.floor(hash01(`${id}:words`) * words.length)], stall: id });
      for (const d of [-1, 1]) instances.push({ ...frameAt(s + d * WAGON_GOODS_M, FRONT_SETBACK_M), part: goodsPart(t.goods), colour: null, look, stall: id });
      stalls.push({ id, market: m.id, side: side.side, s, goods: t.goods, roof: null, colour: paint, look });
      return { goods: t.goods, look, roof: { hex: paint, kind: 'plain', weight: 1 } };
    };
    side.runs.forEach(([s0, s1], ri) => {
      if (side.fill === 'wagon') {
        // Wagons are towed in on the day: nothing of them stands before trading.
        if (state === 'open') for (const s of wagonSlots(s0, s1)) placeWagon(s);
        return;
      }
      const vanStart = ri === 0 && side.vans?.includes('start'), vanEnd = ri === side.runs.length - 1 && side.vans?.includes('end');
      for (const [want, at] of [[vanStart, s0 + VAN.length / 2], [vanEnd, s1 - VAN.length / 2]] as const) {
        if (!want || s1 - s0 < VAN_SLOT_M) continue;
        const id = `${m.id}/${side.side}/van@${at.toFixed(1)}`, f = frameAt(at, FRONT_SETBACK_M + VAN.width / 2);
        const colour = P.vans[Math.floor(hash01(id) * P.vans.length)];
        // The van's +y side carries the serving hatch: it faces the aisle like the stalls.
        instances.push({ part: 'van', lng: f.lng, lat: f.lat, yaw: f.yaw, colour, stall: id });
        stalls.push({ id, market: m.id, side: side.side, s: at, goods: 'van', roof: null, colour });
      }
      const numbered = side.pitches?.filter(([, s]) => s > s0 && s < s1);
      const slots: { s: number; nr?: number }[] = numbered?.map(([nr, s]) => ({ s, nr }))
        ?? stallSlots(s0, s1, vanStart && s1 - s0 >= VAN_SLOT_M ? VAN_SLOT_M : 0, vanEnd && s1 - s0 >= VAN_SLOT_M ? VAN_SLOT_M : 0).map(s => ({ s }));
      const ruleOf = (k: number): Rule | null => {
        const nr = slots[k].nr;
        if (nr === undefined || !plan) return null;
        const after = slots[k + 1]?.nr;
        return {
          named: tradeOf(plan, nr), own: ownStandAt(plan, nr), next: after === undefined ? null : tradeOf(plan, after)?.goods ?? null,
          barred: g => plan.onlyLooks?.[g] ?? [],
          may: g => !mayTrade(plan, nr, g) ? 0 : bakesLikely(g) && (plan.bakeHeavy.includes(nr) || plan.bakeLight.includes(nr)) ? BAKES_MORE : 1,
        };
      };
      let before: NamedTrade | null = null;
      for (const [k, { s, nr }] of slots.entries()) {
        if (nr !== undefined && plan && emptyAt(plan, nr)) { prev = null; before = null; continue; }
        const joined = nr !== undefined && plan ? wagonOf(plan, nr) : null;
        if (joined && slots[k - 1]?.nr !== undefined && joined.includes(slots[k - 1].nr!)) continue;
        const id = `${m.id}/${side.side}/${nr === undefined ? s.toFixed(1) : `nr${nr}`}`, rule = ruleOf(k);
        if (joined && rule?.named && rule.named.goods !== 'poffertjes') {
          const last = slots.filter(x => x.nr !== undefined && joined.includes(x.nr)).at(-1)!, mid = (s + last.s) / 2, f = frameAt(mid, FRONT_SETBACK_M);
          // Wagons are towed in on the day.
          const c = state === 'open' ? placeNamedWagon(mid, id, { ...rule.named, goods: rule.named.goods }) : null;
          prev = c; before = null;
          if (c) seen.push({ lng: f.lng, lat: f.lat, goods: c.goods, look: c.look, hex: c.roof.hex });
          continue;
        }
        const tight = nr !== undefined && k % 2 === 1 && s - slots[k - 1].s < STALL.length + STALL_GAP_M - 0.02;
        const f = frameAt(s, FRONT_SETBACK_M + (tight ? STAGGER_M : 0));
        // Pitches side by side kept for one trade read as one trader: one canvas, one cloth, one board.
        const same: boolean = !!rule?.named && rule.named === before && !!prev;
        const pick: Choice = same ? prev! : chooseStall(P, id, f, prev, seen, side.fill !== 'flea', rule);
        prev = pick; before = rule?.named ?? null;
        seen.push({ lng: f.lng, lat: f.lat, goods: pick.goods, look: pick.look, hex: pick.roof.hex });
        // The flea market has no frames to stand empty: its traders bring their own tables.
        if (state === 'setup' && side.fill === 'flea') continue;
        if (state === 'setup') {
          // Before trading the frames stand bare (stallKit.ts bareModel); the trader's choices are picked all the same so
          // a stall keeps its id and its later canvas.
          instances.push({ part: 'stall-bare', lng: f.lng, lat: f.lat, yaw: f.yaw, colour: null, stall: id });
          stalls.push({ id, market: m.id, side: side.side, s, goods: pick.goods, roof: null, colour: pick.roof.hex });
          continue;
        }
        const on = { lng: f.lng, lat: f.lat, yaw: f.yaw, stall: id };
        if (state === 'open' && rule?.named?.goods === 'poffertjes') {
          instances.push({ ...on, part: 'poffertjes', colour: null }, { ...on, part: 'sign-top', colour: null, sign: POFFERTJES_CELL });
          stalls.push({ id, market: m.id, side: side.side, s, goods: 'poffertjes', roof: null, colour: '#c22a30' });
          prev = null;
          continue;
        }
        if (side.fill === 'flea') {
          // Bare tables under the open sky; clothes hang on rails of their own.
          if (pick.goods !== 'rails') instances.push({ ...on, part: 'stall-table', colour: COUNTER_CLOTHS[Math.floor(hash01(`${id}:cloth`) * COUNTER_CLOTHS.length)] });
          instances.push({ ...on, part: goodsPart(pick.goods), colour: pick.goods === 'general' ? '#8a7a5c' : null, look: pick.look });
          stalls.push({ id, market: m.id, side: side.side, s, goods: pick.goods, roof: null, colour: '', look: pick.look });
          continue;
        }
        const { goods, look } = pick, parasol = pick.roof.kind === 'parasol';
        if (goods === 'coffee') {
          // A cart under its own parasol, a table beside it.
          const tone = CART_TONES[Math.floor(hash01(`${id}:cart`) * CART_TONES.length)];
          instances.push({ ...on, part: 'goods-coffee', colour: tone, look });
          stalls.push({ id, market: m.id, side: side.side, s, goods, roof: null, colour: tone, look });
          continue;
        }
        const words = signsFor(goods, look).filter(w => !rule || !plan?.onlySigns?.includes(w)), cell = rule?.named?.sign ?? words[Math.floor(hash01(`${id}:words`) * words.length)];
        if (P.trailers && (!rule || (rule.own && !same && !(rule.named && rule.next === goods))) && TRAILER_TRADES.has(goods) && hash01(`${id}:trailer`) < P.trailers.share) {
          const tone = P.trailers.tones[Math.floor(hash01(`${id}:paint`) * P.trailers.tones.length)];
          instances.push({ ...on, part: 'trailer', colour: tone }, { ...on, part: 'sign-top', colour: null, sign: cell }, { ...on, part: goodsPart(goods), colour: null, look });
          stalls.push({ id, market: m.id, side: side.side, s, goods, roof: null, colour: tone, look });
          continue;
        }
        // The counter's cloth takes the skirt's colour: another one showed as a line at the corner.
        const skirtTone = goods === 'rack' || goods === 'bolts' ? SKIRTS[Math.floor(hash01(`${id}:skirt`) * SKIRTS.length)] : null;
        instances.push({ ...on, part: parasol || pick.roof.kind === 'tent' ? 'stall-table' : 'stall-frame', colour: OWN_CLOTH[goods]?.[look] ?? skirtTone ?? COUNTER_CLOTHS[Math.floor(hash01(`${id}:cloth`) * COUNTER_CLOTHS.length)] });
        instances.push({ ...on, part: 'stall-dress', colour: null, look: (HANGS.has(goods) ? [0, 2] : [0, 0, 1, 2, 3])[Math.floor(hash01(`${id}:dress`) * (HANGS.has(goods) ? 2 : 5))] });
        if (!GROUND_BEFORE.has(goods) && hash01(`${id}:chalk`) < CHALK_SHARE) instances.push({ ...on, part: 'chalk-board', colour: null, look: Math.floor(hash01(`${id}:chalkLook`) * 3) });
        // Flower stalls keep their front for the buckets: no board on a parasol's counter there.
        if (!same && (rule?.named || hash01(`${id}:sign`) < SIGN_SHARE) && !(parasol && goods === 'flowers')) instances.push({ ...on, part: parasol ? 'sign-skirt' : 'sign-top', colour: null, sign: cell });
        instances.push({ part: ROOF_PART[pick.roof.kind], lng: f.lng, lat: f.lat, yaw: f.yaw, colour: pick.roof.hex, stall: id });
        const goodsTone = goods === 'general' ? ['#8a7a5c', '#2f4a6e', '#8c3a34', '#5a5560', '#3d5b4a'][Math.floor(hash01(`${id}:tone`) * 5)]
          // The table skirt under racks and fabric piles (2022-06-13: red; 2019-05-13: dark blue, black, red).
          : skirtTone;
        instances.push({ part: goodsPart(goods), lng: f.lng, lat: f.lat, yaw: f.yaw, colour: goodsTone, stall: id, look });
        if (P.extras) {
          if (hash01(`${id}:crates`) < P.extras.crates) instances.push({ part: 'stall-crates', lng: f.lng, lat: f.lat, yaw: f.yaw, colour: null, stall: id });
          if (hash01(`${id}:flag`) < P.extras.flags) instances.push({ part: 'flag-feather', lng: f.lng, lat: f.lat, yaw: f.yaw, colour: P.extras.flagTones[Math.floor(hash01(`${id}:flagTone`) * P.extras.flagTones.length)], stall: id });
        }
        stalls.push({ id, market: m.id, side: side.side, s, goods, roof: pick.roof.kind, colour: pick.roof.hex, look });
      }
    });
  }
  return { instances, stalls };
}

/** Footprint corners (lng/lat) of a stall instance, front roof edge included: for clearance checks. */
export function stallFootprint(i: Pick<MarketInstance, 'lng' | 'lat' | 'yaw'>): LngLat[] {
  const kx = KX(i.lat), c = Math.cos(i.yaw), s = Math.sin(i.yaw), L = Math.max(STALL.roofLength, STALL.parasolW) / 2;
  const local: [number, number][] = [[-L, STALL.overhang], [L, STALL.overhang], [L, -STALL.depth], [-L, -STALL.depth]];
  return local.map(([x, y]) => [i.lng + (x * c - y * s) / kx, i.lat + (x * s + y * c) / KY]);
}

/** Weekday and hour in Amsterdam for a date (the game has no clock or weekday of its own). */
export function amsterdamClock(date: Date): { day: Weekday; hour: number } {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(date);
  const get = (t: string) => parts.find(p => p.type === t)?.value ?? '';
  const day = ({ Sun: 'Su', Mon: 'Mo', Tue: 'Tu', Wed: 'We', Thu: 'Th', Fri: 'Fr', Sat: 'Sa' } as Record<string, Weekday>)[get('weekday')] ?? 'Mo';
  return { day, hour: Number(get('hour')) + Number(get('minute')) / 60 };
}

/** Whether the register says the market trades at `date` (Amsterdam time). Not used by default: see marketLayer.ts. */
export function marketOpenAt(m: Pick<MarketLine, 'hours'>, date: Date): boolean {
  const { day, hour } = amsterdamClock(date), h = m.hours[day];
  return !!h && hour >= h[0] && hour < h[1];
}

/**
 * What a market shows (lane market-stalls-20261120): 'open' dressed stalls; 'setup' bare frames (the Dappermarkt's
 * 08:40 capture, an hour and more before trading); 'closed' nothing (the frames come down after trading and on
 * non-market days).
 */
export type MarketState = 'open' | 'setup' | 'closed';
/** Bare frames stand this long before opening (h): the 2022-08-31 Dappermarkt capture at 08:40-08:46 for a 9.00 start. */
export const SETUP_HOURS = 3;
/** A market's state on `day` at `hour` (local); no hour = the whole trading day (open when it trades that day). */
export function marketState(m: Pick<MarketLine, 'hours'>, day: Weekday, hour?: number): MarketState {
  const h = m.hours[day];
  if (!h) return 'closed';
  if (hour === undefined) return 'open';
  if (hour >= h[0] && hour < h[1]) return 'open';
  return hour < h[0] && hour >= h[0] - SETUP_HOURS ? 'setup' : 'closed';
}

/**
 * The `?marketDay=` schedule: absent, every market draws open (the game has no clock: the light rig is a fixed
 * afternoon); `Mo`..`Su` that weekday's trading markets; `Mo@8.5` that weekday at 08:30 (bare frames before opening);
 * `now` the Amsterdam weekday and hour. Anything else: absent.
 */
export type MarketSchedule = { day: Weekday; hour?: number } | null;
export function parseMarketDay(value: string | null | undefined, now: () => Date = () => new Date()): MarketSchedule {
  if (!value) return null;
  if (value === 'now') { const c = amsterdamClock(now()); return { day: c.day, hour: c.hour }; }
  const m = /^(Mo|Tu|We|Th|Fr|Sa|Su)(?:@(\d{1,2}(?:\.\d+)?))?$/.exec(value);
  if (!m) return null;
  const hour = m[2] === undefined ? undefined : Number(m[2]);
  return { day: m[1] as Weekday, ...(hour !== undefined && hour < 24 ? { hour } : {}) };
}

export const placeAll = (file: MarketLinesFile, schedule: MarketSchedule = null): { instances: MarketInstance[]; stalls: PlacedStall[] } => {
  const instances: MarketInstance[] = [], stalls: PlacedStall[] = [];
  for (const m of file.markets) {
    const r = placeMarket(m, schedule ? marketState(m, schedule.day, schedule.hour) : 'open');
    instances.push(...r.instances); stalls.push(...r.stalls);
  }
  return { instances, stalls };
};
