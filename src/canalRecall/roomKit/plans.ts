/**
 * What each kind of shop is furnished with: which modules stand where, and in which colours. A kind is a plan over one
 * or more module files, so a tapas bar and a steakhouse can share the restaurant's goods.
 */
import type { Trade } from './common.js';

export type Look = { palette: string[]; floor: 'plain' | 'planks' | 'tiles' | 'checker' /* pink and pale, a sweet shop's */ | 'board' /* light and dark */; wall: 'plain' | 'panels' };
/** A floor piece: module, footprint, and the room it needs along the window (m). */
export type FloorPiece = readonly [id: string, w: number, d: number];
export type Plan = {
  packs: readonly Trade[]; looks: readonly Look[];
  /** Modules of the back wall and the side walls, in turn, 1.2 m each; `wallH` is how tall they are made. */
  back: readonly string[]; sides: readonly string[]; wallH: number; /** A table set before each stretch of side-wall bench. */ benchTables?: string;
  floor: readonly FloorPiece[]; /** Room a floor piece takes along the window and into the room (m). */ pitch?: readonly [number, number]; /** Turn of a floor piece, at most (rad). */ turn?: number; /** Leave every other place empty. */ sparse?: boolean;
  /** A bar across the back of the floor. */ bar?: string;
  /** Double shelves that run from the window to the back in place of floor pieces, one 1.2 m module after another, `end` at the street. */ aisles?: { run: readonly string[]; end: readonly string[]; w: number; endD: number };
  /** At the glass: modules in turn, their depth; `deck` lifts them to the sill, `each` is the room one takes. */
  window: { ids: readonly string[]; d: number; w: number; each: number; deck: boolean; figures?: boolean; fit?: readonly [number, number] };
  lamp: { id: string; /** Hangs in turn with the first. */ alt?: string; each: number };
};

const P = (wall: string, fixture: string, accent: string, accent2: string, floor: string, goods: string[], soft: string): string[] => ['#ffffff', wall, fixture, accent, accent2, floor, ...goods, soft, '#2b2826'];

/** The restaurant's floor, shared by every kitchen: laid tables, benches down the sides, a table in each window. */
const DINING = {
  sides: ['restaurant-bench-mirror', 'restaurant-bench-prints'], wallH: 2.3, benchTables: 'restaurant-table-bench', pitch: [1.75, 1.75], turn: 0.1,
  floor: [['restaurant-table-two', 0.8, 1.55], ['restaurant-table-wood', 1.35, 1.55], ['restaurant-table-four', 1.35, 1.55]],
  window: { ids: ['restaurant-window-table'], d: 0.72, w: 1.6, each: 1.9, deck: false, fit: [0.9, 1.05] }, lamp: { id: 'restaurant-lamp', each: 1.7 },
} satisfies Omit<Plan, 'packs' | 'looks' | 'back'>;
/** The same floor with bare wooden tables, for kitchens that lay no cloth. */
const BARE = { ...DINING, floor: [['restaurant-table-two-wood', 0.8, 1.55], ['restaurant-table-wood', 1.35, 1.55]], window: { ...DINING.window, ids: ['restaurant-window-wood'] } } satisfies Omit<Plan, 'packs' | 'looks' | 'back'>;
const BROWN = {
  packs: ['bar', 'restaurant'], back: ['bar-shelves', 'bar-shelves', 'bar-clock'], sides: ['bar-prints', 'bar-clock'], wallH: 2.3, bar: 'bar-counter', pitch: [1.6, 1.6], turn: 0.25,
  floor: [['bar-table', 0.8, 1.55], ['bar-table-four', 1.2, 1.55]], window: { ids: ['bar-window-table'], d: 0.72, w: 1.6, each: 1.9, deck: false, fit: [0.9, 1.05] }, lamp: { id: 'bar-globe', each: 1.5 },
} satisfies Omit<Plan, 'looks'>;
const CLUB = {
  packs: ['club'], back: ['club-wall-bottles'], sides: ['club-wall-heart', 'club-wall-rays'], wallH: 2.3, bar: 'club-counter', pitch: [1.5, 1.5], turn: 0.4,
  floor: [['club-table', 0.9, 0.9]], window: { ids: ['club-window'], d: 0.6, w: 1.6, each: 1.9, deck: false, fit: [0.9, 1.05] }, lamp: { id: 'club-ball', each: 1.9 },
} satisfies Omit<Plan, 'looks'>;
const CLOTHES = {
  packs: ['fashion'], back: ['fashion-rail', 'fashion-fitting', 'fashion-shelves'], sides: ['fashion-dresses', 'fashion-shelves', 'fashion-rail'], wallH: 2.24,
  floor: [['fashion-table', 1.3, 0.8], ['fashion-round-rail', 1.1, 1.1]], window: { ids: ['a', 'b', 'c', 'd'].map(k => `fashion-figure-${k}`), d: 0.6, w: 0.95, each: 1.05, deck: true, figures: true }, lamp: { id: 'any-track', each: 1.9 },
} satisfies Omit<Plan, 'looks'>;
const SALON = {
  packs: ['salon'], back: ['salon-products', 'salon-wash', 'salon-wash'], sides: ['salon-station'], wallH: 2.3,
  floor: [['salon-desk', 1.4, 0.6]], sparse: true, window: { ids: ['salon-window'], d: 0.5, w: 1.6, each: 1.9, deck: false, fit: [0.8, 1.1] }, lamp: { id: 'any-pendant', each: 1.6 },
} satisfies Omit<Plan, 'looks'>;
const DESKS = {
  packs: ['office'], back: ['office-books', 'office-board', 'office-books'], sides: ['office-books', 'office-sofa', 'office-board'], wallH: 2.3, pitch: [1.95, 1.75], turn: 0.12,
  floor: [['office-desk', 1.5, 1.45], ['office-meeting', 1.7, 1.7]], window: { ids: ['office-window'], d: 0.5, w: 1.6, each: 1.9, deck: false }, lamp: { id: 'any-pendant', each: 1.6 },
} satisfies Omit<Plan, 'looks'>;
/** A food shop: its counter, its wall, its window. */
const FOODSHOP = { packs: ['food'], wallH: 2.3, sparse: true, lamp: { id: 'any-pendant', each: 1.5 } } satisfies Partial<Plan>;
const baskets = (id: string): Plan['window'] => ({ ids: [id], d: 0.6, w: 1.6, each: 1.9, deck: true, fit: [0.85, 1.1] });
const GROCERY = {
  packs: ['grocer'], wallH: 2.3, back: ['grocer-fridge', 'grocer-shelves', 'grocer-fridge'], sides: ['grocer-shelves', 'grocer-fruit', 'grocer-shelves-b'],
  floor: [['grocer-gondola', 1.5, 0.75], ['grocer-checkout', 1.7, 0.75]], window: baskets('grocer-window-packs'), lamp: { id: 'any-track', each: 1.9 },
} satisfies Omit<Plan, 'looks'>;
/** A supermarket: long double shelves with an offer at the street end of each, lit coolers across the back, fruit at the glass. */
const HALL = {
  packs: ['super'], wallH: 2.3, back: ['super-dairy', 'super-cheese', 'super-dairy'], floor: [],
  window: { ids: ['super-bananas', 'super-pallet', 'super-apples'], d: 0.8, w: 1.6, each: 1.75, deck: false, fit: [0.8, 1.12] }, lamp: { id: 'super-strip', each: 1.9 },
} satisfies Partial<Plan>;
const HALL_GOODS = ['#cf3a2c', '#ee8a2a', '#2a6fb4', '#4f9a45', '#f5efdc', '#7b4f92', '#f0c93a', '#5d3b26'];
const TAKE = {
  packs: ['takeaway', 'cafe'], wallH: 2.3, back: ['take-kitchen'], sides: ['take-ledge', 'take-drinks'], bar: 'take-counter',
  floor: [['cafe-table', 1.5, 0.75]], turn: 0.4, window: { ids: ['cafe-window-bar'], d: 0.5, w: 1.6, each: 2, deck: false }, lamp: { id: 'any-pendant', each: 1.4 },
} satisfies Omit<Plan, 'looks'>;
const PLAN_LIST = {
  shoes: {
    packs: ['shoes'], looks: [
      { palette: P('#efe4d0', '#b98552', '#2f5d4a', '#d98e3c', '#b88a5c', ['#c98a3e', '#5b3a26', '#3d3a38', '#8a9a5b', '#d9b98a', '#a8452f', '#2f4a68', '#e9e2d4'], '#f3ead9'), floor: 'planks', wall: 'panels' },
      { palette: P('#e9eef0', '#dfe3e4', '#ef6a4c', '#2f6f8f', '#cfd3d2', ['#f2f2ee', '#e4574a', '#2c5c9a', '#f0b93a', '#2a2a2e', '#57a88a', '#c9b7e0', '#8b8f96'], '#ffffff'), floor: 'tiles', wall: 'plain' },
      { palette: P('#f0dcd2', '#8a5a3c', '#c2543c', '#e8c27a', '#a97c55', ['#7a4a2e', '#b5794a', '#2e2b2b', '#c9a37a', '#6b2f2b', '#e6dcc8', '#4a5a48', '#d8a03c'], '#f8efe4'), floor: 'planks', wall: 'plain' },
    ],
    back: ['shoes-wall-boots', 'shoes-wall-boxes', 'shoes-wall-mixed'], sides: ['shoes-wall-boots', 'shoes-wall-boxes', 'shoes-wall-mixed'], wallH: 2.24,
    floor: [['shoes-table', 1.5, 0.8], ['shoes-bench', 1.3, 0.45]], window: { ids: ['shoes-window'], d: 0.55, w: 1.6, each: 2, deck: true }, lamp: { id: 'any-track', each: 1.9 },
  },
  sports: {
    packs: ['sports'], looks: [
      { palette: P('#e8ecef', '#3a3f46', '#38b0de', '#ff7a45', '#c4c8cb', ['#2f333b', '#6f7a88', '#49b6d6', '#e9eaec', '#8f6fc4', '#b9c4a4', '#e2696f', '#24304a'], '#f2f4f5'), floor: 'tiles', wall: 'panels' },
      { palette: P('#f3efe6', '#c79a63', '#f2542d', '#1f8a70', '#c9a274', ['#f2542d', '#2b2d33', '#f5efe3', '#1f8a70', '#f2b632', '#3f5fa8', '#d9d9d9', '#8c2f39'], '#fbf8f1'), floor: 'planks', wall: 'plain' },
    ],
    back: ['sports-rail-tops', 'sports-poster', 'sports-rail-legs'], sides: ['sports-rail-legs', 'sports-rail-tops'], wallH: 2.22,
    floor: [['sports-table', 1.4, 0.75], ['sports-weights', 1.3, 0.55]], window: { ids: ['a', 'b', 'c', 'd'].map(k => `sports-figure-${k}`), d: 0.6, w: 0.95, each: 0.95, deck: true, figures: true }, lamp: { id: 'any-track', each: 1.9 },
  },
  candy: {
    packs: ['candy'], looks: [
      { palette: P('#ffe3ea', '#b3703c', '#ec5b8c', '#48b9b2', '#fff3f0', ['#e8313f', '#ff9f2e', '#ffd93b', '#6cc04a', '#3fa7e0', '#9b5de5', '#ff7bac', '#fff6ea'], '#fff7f2'), floor: 'checker', wall: 'panels' },
      { palette: P('#dff3f0', '#a9764a', '#2f9ec4', '#ffcf45', '#fdf6e6', ['#ff5a5f', '#ffb400', '#fff1a8', '#7ed957', '#2ec4b6', '#7a5cff', '#ff8fc7', '#ffffff'], '#fffaf0'), floor: 'checker', wall: 'plain' },
    ],
    back: ['candy-wall-mix', 'candy-wall-jars', 'candy-wall-lollies'], sides: ['candy-wall-mix', 'candy-wall-jars', 'candy-wall-lollies'], wallH: 2.2,
    floor: [['candy-counter', 1.6, 0.6]], sparse: true, window: { ids: ['candy-barrels'], d: 0.7, w: 1.6, each: 2, deck: true, fit: [0.85, 1] }, lamp: { id: 'any-track', each: 1.9 },
  },
  cafe: {
    packs: ['cafe'], looks: [
      { palette: P('#f1e7d6', '#b57f4e', '#d9603b', '#bcd2c4', '#b98d62', ['#8a5a3a', '#e3b04b', '#5f8a6f', '#d97b5a', '#f0e6d4', '#3f5b6b', '#c7a27c', '#a33f35'], '#f6efe2'), floor: 'planks', wall: 'plain' },
      { palette: P('#e4ebe4', '#c99b6b', '#2f7f6f', '#f0c9b8', '#d8d2c4', ['#6b4430', '#efc75e', '#2f7f6f', '#e58f6c', '#f4ecdc', '#54708a', '#cdb08a', '#b94e48'], '#f5f3ea'), floor: 'tiles', wall: 'panels' },
    ],
    back: ['cafe-back', 'cafe-menu', 'cafe-back'], sides: ['cafe-bench'], wallH: 2.3,
    floor: [['cafe-table', 1.5, 0.75]], turn: 0.5, bar: 'cafe-bar', window: { ids: ['cafe-window-bar'], d: 0.5, w: 1.6, each: 2, deck: false }, lamp: { id: 'any-pendant', each: 1.25 },
  },
  // Sit-down: laid tables and benches, no counter to order at and no menu on the wall (David on Mamas & Tapas).
  restaurant: {
    packs: ['restaurant'], looks: [
      { palette: P('#f0dfc6', '#8d5a36', '#b5432f', '#e0a94a', '#b98a5e', ['#a83a30', '#e3b04b', '#3f6b5a', '#d97b4a', '#efe3cb', '#35586e', '#8c5a3a', '#6d2a35'], '#f3e2c8'), floor: 'planks', wall: 'panels' },
      { palette: P('#dfe8dc', '#7a5236', '#2f6f5c', '#d9a35a', '#c2996c', ['#2f6f5c', '#d8b04e', '#b9573c', '#7da58a', '#f1ead8', '#4a6a86', '#a5714a', '#7c2f3a'], '#dfe6d3'), floor: 'planks', wall: 'panels' },
      { palette: P('#f3e8dc', '#5f4433', '#34567c', '#e39a5c', '#cfc3b0', ['#34567c', '#e6c15c', '#c4583e', '#6f9c86', '#f5efe2', '#8fb0c4', '#94653f', '#7a2c3a'], '#efe4d2'), floor: 'board', wall: 'plain' },
      { palette: P('#f4d9c4', '#9a6a42', '#c9653c', '#3f8578', '#c49b70', ['#d0573a', '#f0c257', '#3f8578', '#e79a6b', '#fbf1df', '#46698a', '#a9744a', '#94374a'], '#f7e0cb'), floor: 'tiles', wall: 'plain' },
    ],
    ...DINING, back: ['restaurant-back-bar', 'restaurant-kitchen', 'restaurant-wine'],
  },
  tapas: { ...BARE, packs: ['restaurant', 'cuisine'], back: ['cuisine-tiles', 'restaurant-back-bar', 'restaurant-kitchen'], looks: [
    { palette: P('#f6dfc2', '#7d4c2e', '#c8452c', '#1f6f86', '#c67a52', ['#c8452c', '#f0b93a', '#1f6f86', '#e8874a', '#f7ecd6', '#4f8f6a', '#8a4a2e', '#7a2438'], '#f9e6cb'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f3ead6', '#6b4a34', '#1f5f8a', '#e2a93b', '#c98a5e', ['#e2a93b', '#1f5f8a', '#d4543a', '#f7efdc', '#5f9a72', '#b56a3c', '#2f3f6a', '#8c2f3a'], '#f7eedb'), floor: 'board', wall: 'plain' },
  ] },
  pizzeria: { ...DINING, packs: ['restaurant', 'cuisine'], back: ['cuisine-oven', 'restaurant-wine', 'restaurant-kitchen'], looks: [
    { palette: P('#f5e8d2', '#8a5a38', '#2f7a4e', '#c8402f', '#c98d62', ['#c8402f', '#2f7a4e', '#f2c14e', '#f7efdf', '#7a9a4a', '#b5632f', '#5a3a2a', '#7a2230'], '#f6ead6'), floor: 'tiles', wall: 'plain' },
    { palette: P('#ecdcc6', '#6a4630', '#b53a2c', '#e7b14e', '#b98a5e', ['#b53a2c', '#e7b14e', '#44704a', '#f4ead6', '#93573a', '#34566a', '#c9793f', '#6a2430'], '#f3e4cc'), floor: 'board', wall: 'panels' },
  ] },
  // A French or Dutch kitchen: bottles to the ceiling, dark wood, white cloths, a checkered floor.
  bistro: { ...DINING, packs: ['restaurant'], back: ['restaurant-wine', 'restaurant-back-bar', 'restaurant-wine'], looks: [
    { palette: P('#ead9bd', '#4f3224', '#7a2230', '#c89a4a', '#8a5a3a', ['#7a2230', '#d8b060', '#2f4f44', '#a84a34', '#f2e6cc', '#3a4a5e', '#6a4030', '#4a1f28'], '#ecdcc0'), floor: 'checker', wall: 'panels' },
    { palette: P('#c9d3c4', '#5a3c2a', '#24483c', '#cf9a50', '#7f5638', ['#24483c', '#d8ae58', '#8f3a2e', '#6f8f7a', '#f0e8d4', '#3a5570', '#7a5236', '#4f2230'], '#d3dccc'), floor: 'planks', wall: 'panels' },
  ] },
  // Lebanon to Morocco, Greece and Ethiopia: patterned tiles, copper, bowls of spice, bare tables.
  mezze: { ...BARE, packs: ['restaurant', 'cuisine'], back: ['cuisine-spices', 'cuisine-tiles', 'cuisine-spices'], looks: [
    { palette: P('#f4ead6', '#a8743f', '#1f6f8a', '#e0a03a', '#c98a5a', ['#1f6f8a', '#e0a03a', '#c8502f', '#f5ecd8', '#5a9a8a', '#a8b85a', '#8a4a2a', '#2f3f5a'], '#f6eddb'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f0d8b4', '#7a4a2c', '#b5472a', '#2f7f78', '#b5764a', ['#b5472a', '#2f7f78', '#e8b84a', '#f4e8cf', '#7a3a4a', '#6a8f4a', '#d8803a', '#3f3a4a'], '#f3dfc0'), floor: 'tiles', wall: 'plain' },
  ] },
  // Bottles on every wall and high tables between them.
  wineBar: { ...BROWN, back: ['restaurant-wine', 'bar-shelves', 'restaurant-wine'], sides: ['restaurant-wine', 'bar-prints'], lamp: { id: 'any-pendant', each: 1.5 }, looks: [
    { palette: P('#dccab0', '#5a3a28', '#7a2434', '#cf9c4a', '#94623e', ['#7a2434', '#3f5a3a', '#cf9c4a', '#efe4cc', '#4a2a34', '#8a6a3a', '#5a7a6a', '#b85a3a'], '#e2d2b8'), floor: 'planks', wall: 'panels' },
    { palette: P('#cdd2c6', '#6a4630', '#3f5a48', '#d08a4a', '#9a6c48', ['#3f5a48', '#7a2a38', '#e0c070', '#f0e8d6', '#c8824a', '#4a4a6a', '#8a9a5a', '#4a3028'], '#d6dace'), floor: 'planks', wall: 'plain' },
  ] },
  japanese: { ...BARE, packs: ['restaurant', 'cuisine'], back: ['cuisine-sushi'], sides: ['restaurant-bench-prints', 'restaurant-bench-mirror'], lamp: { id: 'cuisine-lantern', each: 1.7 }, looks: [
    { palette: P('#f2eadb', '#c9a273', '#2f3f5c', '#d2452f', '#d3b58c', ['#2f3f5c', '#d2452f', '#f3efe4', '#8aa07a', '#c9a273', '#3a3a3c', '#e8a07a', '#5f7f94'], '#f4eee0'), floor: 'planks', wall: 'panels' },
    { palette: P('#e6e4d8', '#a87c52', '#c23b2c', '#2f5a50', '#bfa27c', ['#c23b2c', '#2f5a50', '#f1ecdd', '#d8a24a', '#34383c', '#93a98a', '#6f4a34', '#e6b8a0'], '#ece8da'), floor: 'tiles', wall: 'plain' },
  ] },
  asian: { ...BARE, packs: ['restaurant', 'cuisine'], back: ['cuisine-wok', 'restaurant-back-bar'], lamp: { id: 'cuisine-lantern', each: 1.7 }, looks: [
    { palette: P('#f6e2c4', '#7a3f2a', '#cf3527', '#e8b23c', '#a9744c', ['#cf3527', '#e8b23c', '#2f7a5c', '#f5e9d0', '#8a3a2c', '#3f6a8a', '#e88a4a', '#5a2a34'], '#f7e6ca'), floor: 'planks', wall: 'panels' },
    { palette: P('#d8e8dc', '#9a6a42', '#2f8a6a', '#e8713c', '#c8a274', ['#2f8a6a', '#e8713c', '#f2c84e', '#f4eedd', '#b03a30', '#4a7a94', '#8ab06a', '#7a4a30'], '#dcebdd'), floor: 'tiles', wall: 'plain' },
  ] },
  indian: { ...DINING, packs: ['restaurant', 'cuisine'], back: ['restaurant-back-bar', 'cuisine-spices', 'restaurant-kitchen'], looks: [
    { palette: P('#f8d9a8', '#7a4428', '#b5305c', '#e8a02c', '#a9683f', ['#e8a02c', '#b5305c', '#2f8a7a', '#f6e7c8', '#7a3a7a', '#d8542c', '#3f5f9a', '#8a5a2c'], '#fae2b8'), floor: 'tiles', wall: 'panels' },
    { palette: P('#f3e2cc', '#6f3f2a', '#d8662c', '#2f7f8a', '#b57a4c', ['#d8662c', '#2f7f8a', '#f0bf3c', '#c23a4a', '#f7eeda', '#7a4a8a', '#5f8a4a', '#8a4a2a'], '#f6e6cd'), floor: 'planks', wall: 'plain' },
  ] },
  grill: { ...BARE, packs: ['restaurant', 'cuisine'], back: ['cuisine-grill', 'restaurant-back-bar', 'restaurant-wine'], looks: [
    { palette: P('#e8d4bc', '#6a4028', '#a8402a', '#d99a42', '#9a6a44', ['#a8402a', '#d99a42', '#4a5a42', '#efe0c6', '#6a3a28', '#35505f', '#c8733c', '#5a2028'], '#ead8c0'), floor: 'planks', wall: 'panels' },
    { palette: P('#dfe0d6', '#8a5c3a', '#35524a', '#d8713a', '#b08a62', ['#d8713a', '#35524a', '#e8bd4e', '#f1ebdc', '#7a3a2a', '#5a7a8a', '#a87a4a', '#3a2a2a'], '#e4e2d4'), floor: 'planks', wall: 'plain' },
  ] },
  // Walls the smoke has turned brown, black oak, red rugs, few and warm lamps (David 2026-12-25: "not really brown cafe vibe").
  brownBar: { ...BROWN, looks: [
    { palette: P('#a9794a', '#4a2a18', '#8e2a22', '#c79a4a', '#6b4528', ['#8c2f2a', '#c79a41', '#3f5a3a', '#2f3f52', '#dcc79a', '#9a5228', '#4a2f1e', '#5a2a2a'], '#a9794a'), floor: 'planks', wall: 'plain' },
    { palette: P('#96703f', '#3f2415', '#7a2620', '#b88a3c', '#5e3c24', ['#35502f', '#b8862f', '#8a3226', '#d8c49a', '#3a4a58', '#6a3e22', '#c29a4a', '#4a2228'], '#96703f'), floor: 'planks', wall: 'panels' },
    { palette: P('#b08452', '#55311c', '#98322a', '#c98a36', '#704a2c', ['#98382a', '#c98a36', '#33456a', '#dfcaa0', '#4a6a4a', '#74421f', '#c8a048', '#402026'], '#b08452'), floor: 'planks', wall: 'panels' },
  ] },
  cocktailBar: { ...CLUB, back: ['club-wall-bottles'], lamp: { id: 'any-pendant', each: 1.5 }, looks: [
    { palette: P('#2f4a48', '#4a3022', '#1f6a62', '#e8a04a', '#4e3a2c', ['#e86a5a', '#2fb0a0', '#f0c04a', '#a070d8', '#f3ead8', '#3f9fd0', '#e8943a', '#d04a80'], '#2f4a48'), floor: 'planks', wall: 'panels' },
    { palette: P('#4a2a3c', '#3a2620', '#a83260', '#f0a03c', '#4a342a', ['#e0487a', '#f0a03c', '#3fa0b0', '#f7ecdc', '#8a6ac0', '#68b07a', '#f0743c', '#4a6ab0'], '#4a2a3c'), floor: 'planks', wall: 'plain' },
  ] },
  queerBar: { ...CLUB, back: ['club-wall-bottles', 'club-wall-heart'], looks: [
    { palette: P('#3a2444', '#2a1c2c', '#d8407a', '#3f7ad0', '#33262f', ['#ff4a42', '#ff962c', '#ffe03a', '#4fd06a', '#4a90ff', '#a860f0', '#ff5ab0', '#40e0e0'], '#3a2444'), floor: 'plain', wall: 'plain' },
    { palette: P('#22304e', '#1e2230', '#e0486a', '#8a4ac8', '#2a2c38', ['#ff4a42', '#ff962c', '#ffe03a', '#4fd06a', '#4a90ff', '#a860f0', '#ff5ab0', '#40e0e0'], '#22304e'), floor: 'plain', wall: 'plain' },
  ] },
  bags: { packs: ['wear'], back: ['wear-bag-shelves', 'wear-luggage-wall'], sides: ['wear-luggage-wall', 'wear-bag-shelves'], wallH: 2.3, floor: [['wear-luggage', 1.3, 0.9]], window: { ids: ['wear-bag-window'], d: 0.6, w: 1.6, each: 1.8, deck: true, fit: [0.8, 1.1] }, lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#efe4d2', '#9a6a42', '#c8553a', '#2f5f6a', '#c49a6c', ['#8a4a2c', '#c8553a', '#2f5f6a', '#d9a441', '#2f2f3a', '#c49a78', '#6f7f4a', '#a83a4a'], '#f6eddf'), floor: 'planks', wall: 'panels' },
    { palette: P('#dfeaea', '#e8e2d6', '#e0a030', '#c8486a', '#d5cfc4', ['#2f6f8a', '#e0a030', '#c8486a', '#3a3f4a', '#7ab0a4', '#f0ede4', '#d8643a', '#6a5a8a'], '#eef4f3'), floor: 'tiles', wall: 'plain' },
  ] },
  secondHand: { packs: ['wear'], back: ['wear-thrift-rail', 'wear-thrift-shelf'], sides: ['wear-thrift-shelf', 'wear-thrift-rail'], wallH: 2.3, floor: [['wear-thrift-round', 1.2, 0.7], ['wear-thrift-crates', 1.3, 0.8]], turn: 0.2, window: { ids: ['wear-thrift-window'], d: 0.6, w: 1.6, each: 1.8, deck: true, fit: [0.8, 1.1] }, lamp: { id: 'wear-soft-lamp', each: 1.6 }, looks: [
    { palette: P('#f1dfb8', '#8a5a38', '#c8643a', '#2f7a72', '#a87848', ['#c8643a', '#2f7a72', '#e0b040', '#7a3f5a', '#4a6a9a', '#e8d8b8', '#8a9a4a', '#b8404a'], '#f6e9cc'), floor: 'planks', wall: 'plain' },
    { palette: P('#cfe0d4', '#a87848', '#d8923a', '#a83a5a', '#b88a5c', ['#d8923a', '#a83a5a', '#3f6f8a', '#f0e4c8', '#5a7a4a', '#e07a5a', '#6a4a7a', '#c8b04a'], '#dce9df'), floor: 'planks', wall: 'panels' },
    { palette: P('#f3d2c4', '#6a4a3a', '#2f6a7a', '#e8b84a', '#9a6e4a', ['#2f6a7a', '#e8b84a', '#b8483a', '#8ab09a', '#f3e6cf', '#5a3f6a', '#d87a8a', '#4a5a3a'], '#f7dfd4'), floor: 'checker', wall: 'plain' },
  ] },
  kids: { packs: ['wear'], back: ['wear-kids-wall', 'wear-kids-house'], sides: ['wear-kids-house', 'wear-kids-wall'], wallH: 2.3, floor: [['wear-kids-table', 1.2, 0.8]], window: { ids: ['a', 'b', 'c'].map(k => `wear-child-${k}`), d: 0.6, w: 0.8, each: 0.95, deck: true, figures: true }, lamp: { id: 'wear-soft-lamp', each: 1.6 }, looks: [
    { palette: P('#d8ecf0', '#f3ead8', '#f0a03c', '#e8647a', '#e0c49a', ['#f0a03c', '#5aa8c0', '#e8647a', '#8ac07a', '#f7d85a', '#f6efe2', '#7a8ad0', '#e88a5a'], '#e6f3f5'), floor: 'planks', wall: 'plain' },
    { palette: P('#fbe6c4', '#d9b48c', '#3f9a8a', '#f0785a', '#e3cda6', ['#f0785a', '#3f9a8a', '#f6c84a', '#5a7ac0', '#f3e8d8', '#e8a0b0', '#7ab86a', '#a87ac0'], '#fcefd8'), floor: 'planks', wall: 'panels' },
  ] },
  lingerie: { packs: ['wear'], back: ['wear-lingerie-wall', 'wear-lingerie-robes', 'wear-lingerie-wall'], sides: ['wear-lingerie-wall'], wallH: 2.3, floor: [['wear-lingerie-table', 1.2, 0.8]], window: { ids: ['wear-bust-a', 'wear-lingerie-stand', 'wear-bust-b'], d: 0.5, w: 0.7, each: 0.9, deck: true, figures: true }, lamp: { id: 'wear-soft-lamp', each: 1.6 }, looks: [
    { palette: P('#f6dcd8', '#d9b48c', '#b03a5a', '#e8c0a8', '#e0cdb8', ['#b03a5a', '#f3e4d4', '#2f2b33', '#e8a0a8', '#8a9ac0', '#f0c8b8', '#6a2f4a', '#d8d0c4'], '#fae8e4'), floor: 'planks', wall: 'panels' },
    { palette: P('#e6e2ee', '#c8a070', '#5a4a8a', '#e8909a', '#d9cbb8', ['#5a4a8a', '#f3e8dc', '#c8486a', '#2f3040', '#e8909a', '#a8c0d0', '#f0d0b0', '#8a5a78'], '#efebf4'), floor: 'tiles', wall: 'plain' },
  ] },
  boutique: { ...CLOTHES, looks: [
    { palette: P('#f3e6d8', '#c99b6d', '#b5524a', '#5f8f86', '#c9a27a', ['#b5524a', '#e8c9a0', '#5f8f86', '#2f4560', '#f0e8da', '#d99a4a', '#8a6a9a', '#7a8a5a'], '#f8efe4'), floor: 'planks', wall: 'panels' },
    { palette: P('#e4ece6', '#a87c52', '#2f6f6a', '#e8927c', '#cbb391', ['#e8927c', '#2f6f6a', '#f3e9d6', '#e8bd5a', '#3a4a6a', '#a8c0a8', '#b04a5a', '#5a4a42'], '#eef3ec'), floor: 'planks', wall: 'plain' },
    { palette: P('#f6dcd8', '#e6e0d8', '#c8486a', '#3f6a8a', '#d9d2c8', ['#c8486a', '#f2c9b8', '#3f6a8a', '#f7f1e6', '#e3a83c', '#6a9a8a', '#2f2f3a', '#a86a8a'], '#fbeae6'), floor: 'tiles', wall: 'panels' },
    { palette: P('#e2e8ef', '#8a6242', '#e0a030', '#35557a', '#b98f66', ['#35557a', '#e0a030', '#f1ebe0', '#c4553f', '#7a9ab0', '#4f7a5a', '#d8b8a0', '#5a3a4a'], '#eaeff4'), floor: 'planks', wall: 'plain' },
  ] },
  // Men's and women's clothes apart (David 2026-12-25: "do we really have 500 generic boutiques?"): coats, shirts and trousers, or dresses.
  menswear: { ...CLOTHES, back: ['fashion-men', 'fashion-fitting', 'fashion-shelves'], sides: ['fashion-shelves', 'fashion-men'], floor: [['fashion-table', 1.3, 0.8]], window: { ...CLOTHES.window, ids: ['fashion-figure-b', 'fashion-figure-d'] }, looks: [
    { palette: P('#dfe3e2', '#6a4a34', '#2f4458', '#b98a4a', '#9a7450', ['#2f4458', '#8a8f94', '#c9b08a', '#4a5a44', '#f0ece2', '#6b3a34', '#5a6f88', '#2e2f34'], '#e6e8e4'), floor: 'planks', wall: 'panels' },
    { palette: P('#e9dfcf', '#4a3a30', '#3f5a48', '#c8824a', '#a98256', ['#3f5a48', '#d8c8a8', '#35455e', '#a8583a', '#f2ece0', '#7a7f7a', '#5a4436', '#8fa3b0'], '#efe6d8'), floor: 'planks', wall: 'plain' },
  ] },
  womenswear: { ...CLOTHES, back: ['fashion-dresses', 'fashion-fitting', 'fashion-rail'], sides: ['fashion-dresses', 'fashion-shelves', 'fashion-dresses'], window: { ...CLOTHES.window, ids: ['fashion-figure-a', 'fashion-figure-c'] }, looks: [
    { palette: P('#f4e4dd', '#b98a62', '#b8566a', '#d8a85a', '#c9a57c', ['#b8566a', '#e8c8b8', '#5a7a6a', '#f2e6d2', '#d88a5a', '#7a5a8a', '#8fb0b8', '#3f4a5a'], '#f7ebe4'), floor: 'planks', wall: 'plain' },
    { palette: P('#e6ebe2', '#c09a6c', '#4f7a68', '#d88a6a', '#d0c4ac', ['#4f7a68', '#e8b0a0', '#f4ecd8', '#c8684a', '#8a9fc0', '#d8b850', '#a8688a', '#5a4a4a'], '#eef1e8'), floor: 'tiles', wall: 'panels' },
  ] },
  hairdresser: { ...SALON, looks: [
    { palette: P('#f1e9dc', '#b98a5c', '#2f3a40', '#7fb0a4', '#d5cbb8', ['#e8a04a', '#2f6f7a', '#f0ede4', '#c8584a', '#7fb0a4', '#5a4a6a', '#d9c49a', '#3a3a3e'], '#f4ede2'), floor: 'tiles', wall: 'plain' },
    { palette: P('#e2ecea', '#d8b088', '#b8453a', '#f0c9a0', '#c8a57e', ['#b8453a', '#3f7f8a', '#f3eee2', '#e8b04a', '#8a6aa0', '#6aa07a', '#2f3a4a', '#e0a08a'], '#eef3f0'), floor: 'planks', wall: 'panels' },
    { palette: P('#f3dcd4', '#8a5f42', '#2f6a6a', '#e8a088', '#e3dacb', ['#2f6a6a', '#e8a088', '#f7f0e4', '#d8a040', '#a8506a', '#5a7aa0', '#8ab08a', '#4a3a34'], '#f8e9e2'), floor: 'board', wall: 'plain' },
  ] },
  beautySalon: { ...SALON, back: ['salon-products', 'salon-wash', 'salon-products'], sides: ['salon-products'], floor: [['salon-bed', 1.9, 0.75], ['salon-nails', 1.1, 1.3], ['salon-nails', 1.1, 1.3]], window: { ...SALON.window, ids: ['salon-window-low'] }, looks: [
    { palette: P('#f8e2e0', '#d9b48c', '#d8788a', '#a8cdc0', '#e6d6c4', ['#d8788a', '#f0c0b0', '#a83a5a', '#f6ead8', '#a8cdc0', '#e0a860', '#b89ac8', '#6a4a5a'], '#fbeeea'), floor: 'planks', wall: 'plain' },
    { palette: P('#e3eee4', '#c49a6c', '#5f9a80', '#f2c4a8', '#d8c6a8', ['#5f9a80', '#f2c4a8', '#e8d8b0', '#f8f2e6', '#c87a5a', '#8ab0c0', '#d8a0b0', '#4a6a5a'], '#edf4ec'), floor: 'planks', wall: 'panels' },
  ] },
  office: { ...DESKS, looks: [
    { palette: P('#eef0ea', '#c49a68', '#2f6f8f', '#e8a24a', '#b9aa94', ['#2f6f8f', '#e8a24a', '#c4553f', '#f3efe4', '#5f8a6a', '#d8c49a', '#4a4f5c', '#8fb0c0'], '#f4f3ec'), floor: 'planks', wall: 'plain' },
    { palette: P('#e6ece4', '#8f6a48', '#c8603f', '#4f8a78', '#a9a89c', ['#c8603f', '#4f8a78', '#e8c060', '#f1ecdf', '#3f5a80', '#a88a6a', '#8a4a5a', '#c0ccb8'], '#edf1ea'), floor: 'plain', wall: 'panels' },
    { palette: P('#f3e8d8', '#b8875a', '#3f7a5c', '#d8785a', '#c4b098', ['#3f7a5c', '#d8785a', '#efe6d2', '#e3b04a', '#4a6a90', '#7a5a4a', '#a8c0a0', '#5a3f5a'], '#f7eee1'), floor: 'planks', wall: 'plain' },
  ] },
  practice: { ...DESKS, back: ['office-board', 'office-sofa'], sides: ['office-sofa'], floor: [['office-reception', 2.1, 0.8]], sparse: true, looks: [
    { palette: P('#e9f1ee', '#d8b48a', '#4fa08a', '#f0b878', '#cfd2c8', ['#4fa08a', '#f0b878', '#7ab0d0', '#f6f2e8', '#e08070', '#b8c8a0', '#4a6a80', '#d8c8b0'], '#f2f6f3'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f1ece0', '#c8a070', '#3f7fa8', '#e89a6a', '#d5c8b0', ['#3f7fa8', '#e89a6a', '#a8c8b8', '#f8f3e8', '#d8b050', '#6a9a7a', '#8a6a8a', '#4a4a55'], '#f6f1e7'), floor: 'planks', wall: 'panels' },
  ] },
  dental: { ...DESKS, back: ['office-sofa'], sides: ['office-sofa'], floor: [['office-dental', 1.9, 0.9], ['office-reception', 2.1, 0.8]], sparse: true, looks: [
    { palette: P('#e6f1f2', '#dfe6e4', '#3f9ab0', '#f2b88a', '#d6dcd8', ['#3f9ab0', '#f2b88a', '#a8d0c8', '#f8f5ec', '#e88a7a', '#7ab08a', '#4a6a8a', '#d8d0b8'], '#f1f7f7'), floor: 'tiles', wall: 'plain' },
  ] },
  hotel: { ...DESKS, back: ['office-keys', 'office-books', 'office-keys'], sides: ['office-sofa', 'office-books'], floor: [['office-luggage', 1.1, 0.7], ['office-lounge', 1.9, 1.2]], pitch: [2.3, 1.8], bar: 'office-reception', packs: ['office', 'bar'], lamp: { id: 'bar-globe', each: 1.7 }, looks: [
    { palette: P('#f1dfc4', '#8a5a38', '#8f2f3a', '#d9a850', '#b08458', ['#8f2f3a', '#d9a850', '#35566a', '#f0e6d0', '#5f7f5a', '#a86a42', '#6a4a6a', '#c8b088'], '#f3e4cc'), floor: 'board', wall: 'panels' },
    { palette: P('#dfe8e4', '#7a5238', '#2a6464', '#e0a85c', '#b9946a', ['#2a6464', '#e0a85c', '#b8503f', '#f0ead8', '#4a5f8a', '#8aa890', '#8a5a3a', '#d8c0a8'], '#e8eee9'), floor: 'planks', wall: 'panels' },
  ] },
  bakery: { ...FOODSHOP, back: ['food-wall-bread'], sides: ['food-wall-bread', 'food-wall-jars'], floor: [['food-counter-bread', 1.5, 0.8]], window: baskets('food-window-bread'), looks: [
    { palette: P('#f4e6cc', '#b07a48', '#c8653c', '#5f8a7a', '#c99f6e', ['#c8653c', '#e8c060', '#5f8a7a', '#f5ecd8', '#8a5a3a', '#a8b88a', '#d89a7a', '#4a5a6a'], '#f7ecd8'), floor: 'tiles', wall: 'panels' },
    { palette: P('#e3ece4', '#c4915c', '#3f7a70', '#f0c08a', '#d8c4a0', ['#3f7a70', '#f0c08a', '#d86a4a', '#f7f0e0', '#a8743f', '#7aa8b0', '#e0b04a', '#6a4a3a'], '#eff3ea'), floor: 'board', wall: 'plain' },
  ] },
  cheeseShop: { ...FOODSHOP, back: ['food-wall-cheese'], sides: ['food-wall-cheese', 'food-wall-jars'], floor: [['food-counter-cheese', 1.5, 0.8]], window: baskets('food-window-cheese'), looks: [
    { palette: P('#f6e8c4', '#8a5a34', '#2f6a4a', '#e8b03a', '#b98a58', ['#2f6a4a', '#e8b03a', '#c8502e', '#f7efda', '#7a4a2a', '#4a7a94', '#d8925a', '#5a3a3a'], '#f8ecce'), floor: 'planks', wall: 'panels' },
    { palette: P('#e6edf0', '#a8743f', '#2f5f94', '#f0b840', '#c8a070', ['#2f5f94', '#f0b840', '#d8582e', '#f7f2e4', '#8a5a34', '#5f9a7a', '#e0a878', '#3a3f5a'], '#f3efe0'), floor: 'board', wall: 'plain' },
  ] },
  butcher: { ...FOODSHOP, packs: ['food', 'larder'], back: ['food-wall-meat'], sides: ['food-wall-meat'], floor: [], bar: 'food-coldcase-meat', window: baskets('larder-window-meat'), looks: [
    { palette: P('#f3ebe0', '#8a4f34', '#a8322c', '#e8d8c0', '#d8cfc0', ['#a8322c', '#e8c878', '#4a6a5a', '#f7f1e4', '#c8704a', '#5a7a94', '#8a5a3a', '#3f3a3a'], '#f6efe4'), floor: 'tiles', wall: 'plain' },
    { palette: P('#e4ecea', '#a87a50', '#2f4f6a', '#d8564a', '#ddd4c4', ['#d8564a', '#2f4f6a', '#f0d08a', '#f7f2e6', '#8a4a3a', '#7a9a7a', '#d8a87a', '#4a3a3f'], '#f1f3ee'), floor: 'board', wall: 'plain' },
  ] },
  fishmonger: { ...FOODSHOP, packs: ['food', 'larder'], back: ['food-wall-fish'], sides: ['food-wall-fish', 'larder-wall-pantry'], floor: [['food-counter-fish', 1.5, 0.8]], window: baskets('larder-window-fish'), looks: [
    { palette: P('#e2eff2', '#d8e2e0', '#2f7fae', '#f0884a', '#c8d6d8', ['#2f7fae', '#f0884a', '#f7f3e6', '#5fb0a8', '#e8c04a', '#d8543f', '#8fb8d0', '#2f4a6a'], '#eef6f7'), floor: 'tiles', wall: 'plain' },
  ] },
  pastryShop: { ...FOODSHOP, back: ['food-wall-choc'], sides: ['food-wall-choc'], floor: [['food-counter-pastry', 1.5, 0.8]], window: baskets('food-window-pastry'), looks: [
    { palette: P('#f8e0dc', '#8a5438', '#7a3a34', '#f0b8a8', '#c89a74', ['#7a3a34', '#f0b8a8', '#e0a850', '#f9f0e2', '#5a3a2a', '#a8c0b0', '#d8687a', '#c8905a'], '#fbece7'), floor: 'board', wall: 'panels' },
    { palette: P('#f3e8d0', '#6a4030', '#c8923a', '#4f8078', '#b88a60', ['#c8923a', '#5a3628', '#4f8078', '#f7eedc', '#a84a3a', '#e8c89a', '#8a6a8a', '#7a4a30'], '#f6eddb'), floor: 'planks', wall: 'panels' },
  ] },
  nutShop: { ...FOODSHOP, packs: ['nuts', 'brew'], back: ['nuts-wall'], sides: ['nuts-wall'], floor: [['brew-counter', 1.6, 0.7]], window: baskets('nuts-window'), looks: [
    { palette: P('#f3e8d2', '#a8703c', '#b5502e', '#3f6a4a', '#b98a5a', ['#b5502e', '#e8b84a', '#3f6a4a', '#f3ead2', '#8a4a2a', '#d8925a', '#5a7a8a', '#4a3a3a'], '#f6eedc'), floor: 'planks', wall: 'panels' },
    { palette: P('#e4ece2', '#c89a64', '#2f6a5a', '#e0a03a', '#c8ae88', ['#2f6a5a', '#e0a03a', '#c8542e', '#f5efe0', '#7a4a2a', '#8aa86a', '#d8b08a', '#3a4a4a'], '#eff3ea'), floor: 'tiles', wall: 'plain' },
  ] },
  deli: { ...FOODSHOP, packs: ['food', 'larder', 'restaurant'], back: ['larder-wall-pantry', 'food-wall-cheese', 'restaurant-wine'], sides: ['larder-wall-pantry', 'food-wall-meat'], floor: [['food-counter-salad', 1.5, 0.8]], window: baskets('larder-window-deli'), looks: [
    { palette: P('#f1e6cc', '#7a4f32', '#3f6a4a', '#d8853a', '#b88a5a', ['#d8853a', '#3f6a4a', '#b8402f', '#f3ead2', '#e8c050', '#5a7a8a', '#8a4a2a', '#4a3a4a'], '#f5ecd6'), floor: 'board', wall: 'panels' },
    { palette: P('#e2ebe0', '#a87848', '#b04a34', '#e8b84a', '#c8a878', ['#b04a34', '#e8b84a', '#4a7a5a', '#f5efe0', '#c87a4a', '#3f5a78', '#a8b070', '#6a3a34'], '#edf2e8'), floor: 'planks', wall: 'plain' },
  ] },
  // Tea and herbs loose from the tin and the drawer; coffee burnt in the shop.
  teaShop: { ...FOODSHOP, packs: ['brew'], back: ['brew-wall-tins', 'brew-wall-drawers', 'brew-wall-tins'], sides: ['brew-wall-tins', 'brew-wall-drawers'], floor: [['brew-counter', 1.6, 0.7], ['brew-sacks-leaves', 1.4, 0.7]], window: baskets('brew-window-tea'), looks: [
    { palette: P('#efe6d2', '#7a4a2c', '#2f5a4a', '#c8503a', '#a87a52', ['#2f5a4a', '#1f3f34', '#b8432f', '#8f3426', '#d8a23a', '#b8842c', '#2f4a66', '#223850'], '#f3ead6'), floor: 'planks', wall: 'panels' },
    { palette: P('#e4ebe0', '#a8743f', '#a8402f', '#2f6a6a', '#c0a07a', ['#a8402f', '#84301f', '#2f6a6a', '#204e50', '#e8c060', '#c89c3c', '#e9dfc8', '#c8bda0'], '#eef0e4'), floor: 'board', wall: 'plain' },
  ] },
  roastery: { ...FOODSHOP, packs: ['brew'], back: ['brew-wall-silos'], sides: ['brew-wall-silos', 'brew-wall-tins'], floor: [['brew-roaster', 1.3, 0.95], ['brew-counter', 1.6, 0.7], ['brew-sacks-beans', 1.4, 0.7]], window: baskets('brew-window-coffee'), looks: [
    { palette: P('#ece3d3', '#9a6238', '#b8432c', '#2f4a52', '#b08a62', ['#b8432c', '#2f4a52', '#e0a83a', '#3a2a22', '#f0e4cc', '#5a7a5a', '#d8784a', '#8a9aa0'], '#f3ebdc'), floor: 'planks', wall: 'plain' },
    { palette: P('#dfe6e4', '#c49a6a', '#23606a', '#d8893a', '#c8b89c', ['#23606a', '#d8893a', '#2a2a2c', '#e9e2d2', '#b8503a', '#7a9a8a', '#e8c25a', '#4a3a30'], '#eceeea'), floor: 'board', wall: 'panels' },
  ] },
  grocery: { ...GROCERY, looks: [
    { palette: P('#eef2ee', '#d8dcd8', '#2f86c0', '#f0a030', '#d8d6cc', ['#c9473d', '#e59a3e', '#2f86c0', '#5f9a58', '#f7f2e2', '#7f5a90', '#e9c652', '#66442f'], '#f5f6f2'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f3eee0', '#c49a68', '#3f8a4a', '#e86a3a', '#d6ccb8', ['#e86a3a', '#3f8a4a', '#f2c840', '#3a78b0', '#f7f1e0', '#b8344a', '#8ab050', '#6a4a8a'], '#f8f3e6'), floor: 'tiles', wall: 'plain' },
    { palette: P('#e8edf2', '#cfd6da', '#d8443a', '#2f6aa8', '#d4d6d4', ['#2f6aa8', '#d8443a', '#f2c23a', '#f5f1e6', '#48a070', '#e88a4a', '#7a5aa0', '#3a3a44'], '#f2f4f5'), floor: 'tiles', wall: 'panels' },
  ] },
  albertHeijn: { ...HALL, sides: ['super-dry', 'super-drinks', 'super-beer', 'super-home', 'super-bread', 'super-veg', 'super-dry', 'super-home'], aisles: { run: ['super-run'], end: ['super-end-bonus'], w: 0.84, endD: 0.42 }, looks: [
    { palette: P('#6f6256', '#4b4d50', '#0a9bdc', '#f07d1a', '#b9ab98', HALL_GOODS, '#4a4642'), floor: 'tiles', wall: 'plain' },
  ] },
  supermarket: { ...HALL, sides: ['super-home', 'super-beer', 'super-drinks', 'super-veg', 'super-dry', 'super-home', 'super-drinks', 'super-bread'], aisles: { run: ['super-run'], end: ['super-end-actie'], w: 0.84, endD: 0.42 }, window: { ...HALL.window, ids: ['super-apples', 'super-pallet'] }, looks: [
    { palette: P('#e4e0d8', '#8f9396', '#d8443a', '#d8443a', '#c9c5bc', HALL_GOODS, '#d9d7d2'), floor: 'tiles', wall: 'plain' },
    { palette: P('#e9ece4', '#55595a', '#3f8a4a', '#f0c93a', '#cfcabd', HALL_GOODS, '#dfe0da'), floor: 'tiles', wall: 'plain' },
  ] },
  // Lidl and Aldi: goods in their own cartons on pallets down the middle, hardly a sign, bread by the way in.
  discounter: { ...HALL, sides: ['super-drinks', 'super-dry', 'super-home', 'super-bread', 'super-bread'], aisles: { run: ['super-boxes'], end: [], w: 0.84, endD: 0 }, window: { ...HALL.window, ids: ['super-pallet', 'super-bananas'] }, looks: [
    { palette: P('#eceef0', '#c3c8cc', '#0050aa', '#fff000', '#d2d3d2', HALL_GOODS, '#e4e6e8'), floor: 'tiles', wall: 'plain' },
  ] },
  // Ekoplaza and Odin: wood, crates of greens along the walls, no offers over the shelves.
  organicShop: { ...HALL, back: ['super-dairy', 'super-cheese'], sides: ['super-dry', 'super-veg', 'super-bread', 'super-dry', 'super-veg'], aisles: { run: ['super-run'], end: ['super-end-plain'], w: 0.84, endD: 0.42 }, window: { ...HALL.window, ids: ['super-apples', 'super-bananas'] }, looks: [
    { palette: P('#f1eadb', '#b98a58', '#5f8a3a', '#7fa052', '#c0a078', HALL_GOODS, '#efe8da'), floor: 'planks', wall: 'plain' },
  ] },
  // A toko cooks: dishes in a warm case at the glass and on the counter, the menu over it, one side of the shop for rice, tins and sauces (David 2026-12-27).
  toko: { ...TAKE, packs: ['warung', 'grocer', 'takeaway'], back: ['warung-wall-menu', 'warung-wall'], sides: ['grocer-shelves-b', 'take-drinks', 'grocer-shelves'], floor: [], bar: 'warung-counter', window: baskets('warung-window'), looks: [
    { palette: P('#f7e8c8', '#a8683a', '#c8352c', '#2f8a6a', '#c8a882', ['#c8352c', '#f2b830', '#2f8a6a', '#f7ecd2', '#e8743a', '#3f6fa0', '#8a3a5a', '#a8b83a'], '#f8ecd2'), floor: 'tiles', wall: 'plain' },
  ] },
  // The cooked side of a toko or a Surinamese eethuis: a glass case of dishes, a few tables; no groceries, no burgers.
  warung: { ...TAKE, packs: ['warung', 'cafe', 'takeaway'], back: ['warung-wall-menu', 'warung-wall'], sides: ['warung-wall', 'warung-wall', 'take-drinks'], bar: 'warung-counter', window: baskets('warung-window'), looks: [
    { palette: P('#f3e4c4', '#8a5a34', '#a8382a', '#2f6a5a', '#b98a5a', ['#a8382a', '#e8b83a', '#2f6a5a', '#f3ead2', '#d8743a', '#4a6a8a', '#7a4a2a', '#8a9a4a'], '#f6ecd2'), floor: 'tiles', wall: 'plain' },
    { palette: P('#dfeade', '#a8743f', '#2f7a5a', '#d8853a', '#c4a47a', ['#2f7a5a', '#e8b83a', '#c8442f', '#f5efdc', '#5a8aa8', '#d8853a', '#6a3f2a', '#9ab05a'], '#edf2e4'), floor: 'planks', wall: 'plain' },
  ] },
  artSupplies: { packs: ['craft', 'salon'], back: ['craft-wall-paint', 'craft-wall-canvas', 'craft-wall-paint'], sides: ['craft-wall-canvas', 'craft-wall-paint'], wallH: 2.3, floor: [['craft-easel', 0.9, 0.8]], sparse: true, window: baskets('craft-window-art'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#f3f0e8', '#c89a64', '#2f5a94', '#e8a83a', '#cbb48e', ['#d8402f', '#e8a83a', '#2f8a5a', '#f4efe2', '#2f5a94', '#8a4a8a', '#2f8a94', '#3a3a44'], '#f7f4ec'), floor: 'planks', wall: 'plain' },
    { palette: P('#e6ecec', '#a8743f', '#c8483a', '#2f7a84', '#c0a27a', ['#c8483a', '#2f7a84', '#e8c04a', '#f3efe4', '#5a4a8a', '#5a9a5a', '#e0884a', '#3a3f4a'], '#f0f3f1'), floor: 'plain', wall: 'plain' },
  ] },
  yarnShop: { packs: ['craft', 'salon'], back: ['craft-wall-wool'], sides: ['craft-wall-wool'], wallH: 2.3, floor: [['salon-desk', 1.4, 0.6]], sparse: true, window: baskets('craft-window-wool'), lamp: { id: 'any-pendant', each: 1.6 }, looks: [
    { palette: P('#f3e8d6', '#c4935c', '#b8483f', '#3f7a78', '#c8a87a', ['#b8483f', '#e8b04a', '#3f7a78', '#f0e4cc', '#5a6a9a', '#d88a7a', '#7a9a5a', '#8a5a7a'], '#f7efe0'), floor: 'planks', wall: 'plain' },
  ] },
  // Few things: beds behind doors, a palm and a sun.
  tanning: { packs: ['sun', 'salon'], back: ['sun-wall-doors', 'sun-wall', 'sun-wall-doors'], sides: ['sun-wall-doors', 'sun-wall'], wallH: 2.3, floor: [['sun-bed', 2.1, 0.95], ['salon-desk', 1.4, 0.6]], sparse: true, window: { ids: ['sun-window'], d: 0.6, w: 1.6, each: 2.4, deck: false, fit: [0.85, 1.05] }, lamp: { id: 'any-pendant', each: 1.8 }, looks: [
    { palette: P('#fbecc8', '#d8a868', '#f08a3a', '#3fa0a8', '#e0c89c', ['#f08a3a', '#f2c23a', '#3fa0a8', '#f8f0dc', '#d85a4a', '#7ac0b8', '#a8643a', '#4a4a5a'], '#fdf3da'), floor: 'tiles', wall: 'plain' },
    { palette: P('#dff0f0', '#d8b48a', '#2f8aa8', '#f2b03a', '#e4dcc8', ['#2f8aa8', '#f2b03a', '#e8704a', '#f7f3e4', '#7ac0c8', '#d8a87a', '#4a7a5a', '#3f4a5a'], '#ecf6f4'), floor: 'tiles', wall: 'plain' },
  ] },
  // Quiet rooms behind doors, one table in sight.
  massage: { ...SALON, packs: ['sun', 'salon'], back: ['sun-wall-doors'], sides: ['sun-wall-doors'], floor: [['salon-bed', 1.9, 0.75], ['salon-desk', 1.4, 0.6]], sparse: true, looks: [
    { palette: P('#ecdfc8', '#a8743f', '#6a8a5a', '#d8a45a', '#c0986a', ['#6a8a5a', '#d8a45a', '#b8604a', '#f3ead6', '#8a6a4a', '#a8b88a', '#e0c49a', '#4a4a3f'], '#f3ead8'), floor: 'planks', wall: 'plain' },
    { palette: P('#dfe8e2', '#8a5f3c', '#3f7a74', '#e0a07a', '#b89470', ['#3f7a74', '#e0a07a', '#8aa89a', '#f3ede0', '#6a5a7a', '#c8886a', '#d8c49a', '#3a4442'], '#ecf0ea'), floor: 'planks', wall: 'plain' },
  ] },
  // Where coffee is the point: beans on the wall and in the window, a machine on the bar, a few seats.
  coffeeBar: { packs: ['cafe', 'brew'], back: ['brew-wall-silos', 'cafe-back', 'cafe-menu'], sides: ['cafe-bench', 'brew-wall-tins'], wallH: 2.3, floor: [['cafe-table', 1.5, 0.75]], turn: 0.5, bar: 'cafe-bar', window: baskets('brew-window-coffee'), lamp: { id: 'any-pendant', each: 1.4 }, looks: [
    { palette: P('#efe6d8', '#a86f42', '#2f3f3a', '#d8a45a', '#b98d62', ['#2f3f3a', '#d8a45a', '#b8553a', '#f3ecdc', '#7a9a8a', '#8a5a3a', '#e0c49a', '#4a5a70'], '#f4ecde'), floor: 'planks', wall: 'plain' },
    { palette: P('#e6ebe8', '#c99b6b', '#c8603f', '#a8c4b8', '#cfc8ba', ['#c8603f', '#f0d8a8', '#3f6a6a', '#f5f1e6', '#5a3a2a', '#d8925a', '#8aa8b0', '#3a3a3f'], '#f3f4ee'), floor: 'plain', wall: 'plain' },
    { palette: P('#f3e2da', '#8a5a3a', '#8a3f3a', '#e8c08a', '#b08a68', ['#8a3f3a', '#e8c08a', '#4a6a5a', '#f6eee2', '#c87a5a', '#5a4a6a', '#d8b48a', '#3a2f2c'], '#f7ebe4'), floor: 'board', wall: 'panels' },
  ] },
  greengrocer: { ...GROCERY, back: ['grocer-fruit', 'grocer-shelves', 'grocer-fruit'], sides: ['grocer-fruit'], window: baskets('grocer-window'), looks: [
    { palette: P('#ecf1dc', '#a87a48', '#4a8a3a', '#e88a34', '#cbb48c', ['#4a8a3a', '#e88a34', '#d8483a', '#f7f2dc', '#f2c83a', '#8a4a7a', '#a8b85a', '#5a4a34'], '#f3f4e4'), floor: 'planks', wall: 'plain' },
  ] },
  appliances: { packs: ['white'], back: ['white-wall-fridges', 'white-wall-washers'], sides: ['white-wall-washers', 'white-wall-cookers', 'white-wall-fridges'], wallH: 2.3, floor: [['white-row', 1.85, 0.75]], pitch: [2.2, 1.6], turn: 0, window: baskets('white-window'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#f1f3f3', '#e4e7e8', '#d8452f', '#2f4f7a', '#cdd0cf', ['#d8452f', '#2f3a44', '#f0ede4', '#4f9a8a', '#e8b84a', '#7fa8c0', '#c9ced0', '#3a3a40'], '#f1f3f3'), floor: 'tiles', wall: 'plain' },
    { palette: P('#e6edf2', '#e9ecec', '#2f6fa8', '#f0a03a', '#c6cbcd', ['#c8443a', '#2f6fa8', '#f3efe4', '#3a3f46', '#8ac0a8', '#e8b84a', '#c9ced0', '#6a7a88'], '#e6edf2'), floor: 'tiles', wall: 'plain' },
  ] },
  carpets: { packs: ['rugs'], back: ['rugs-wall-woven', 'rugs-wall-rack', 'rugs-wall-kelim'], sides: ['rugs-wall-rolls', 'rugs-wall-kelim', 'rugs-wall-rack', 'rugs-wall-woven'], wallH: 2.3, floor: [['rugs-pile', 1.6, 1.05], ['rugs-bunch', 1.1, 0.9]], turn: 0.08, window: baskets('rugs-window'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#f1e6d4', '#9a6f45', '#9a2f2a', '#2f4560', '#b98f64', ['#9a2f2a', '#2f4560', '#c98a3c', '#4a6a5a', '#7a3a4a', '#c9b48a', '#6f86a0', '#5a3a2a'], '#f1e6d4'), floor: 'planks', wall: 'plain' },
    { palette: P('#e6e4dc', '#b08a5c', '#2f5a5a', '#b5532f', '#a98a66', ['#7f8f86', '#b5532f', '#2f5a5a', '#d2a24c', '#8a4a5a', '#d6c8b0', '#4a5a7a', '#6a5a4a'], '#e6e4dc'), floor: 'planks', wall: 'plain' },
  ] },
  yoga: { packs: ['yoga'], back: ['yoga-wall-arch', 'yoga-wall-props'], sides: ['yoga-wall-mirror', 'yoga-wall-props'], wallH: 2.3, floor: [['yoga-mat', 0.7, 1.85], ['yoga-mat-rest', 0.7, 1.85], ['yoga-mat-bare', 0.7, 1.85]], pitch: [1.05, 2.1], turn: 0, window: { ...baskets('yoga-window'), deck: false }, lamp: { id: 'yoga-lantern', each: 1.7 }, looks: [
    { palette: P('#f2e9dc', '#c89d6c', '#6f9a8a', '#e6b892', '#cfa678', ['#6f9a8a', '#d98a6a', '#8a7ab0', '#e2b45a', '#b8c4a0', '#7a9ab8', '#c97a8a', '#5a6a60'], '#f2e9dc'), floor: 'planks', wall: 'plain' },
    { palette: P('#e3ebe4', '#b98a5c', '#7a6aa0', '#cfd9b8', '#c49a6c', ['#7a6aa0', '#5f9a8a', '#e0a070', '#d8c890', '#a0b8c8', '#c0788a', '#8aa870', '#5a5a70'], '#e3ebe4'), floor: 'planks', wall: 'plain' },
  ] },
  ducks: { packs: ['duck'], back: ['duck-wall-b', 'duck-wall-a'], sides: ['duck-wall-a', 'duck-wall-b'], wallH: 2.3, floor: [['duck-bath', 1.6, 0.8]], window: baskets('duck-window'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#e4f1f6', '#ffffff', '#e0452f', '#7cc4dc', '#dfe6e6', ['#e0452f', '#2f6fb0', '#f28ab0', '#4fa86a', '#8a5ac0', '#f08a2c', '#2f3a44', '#f7f3ea'], '#d2eaf2'), floor: 'tiles', wall: 'plain' },
  ] },
  burgerBar: { packs: ['burger'], back: ['burger-wall-kitchen'], sides: ['burger-wall-booth', 'burger-wall-kiosk'], wallH: 2.3, bar: 'burger-counter', floor: [['burger-table', 0.75, 1.55], ['burger-table-four', 1.25, 1.55]], pitch: [1.65, 1.75], turn: 0.05, window: { ids: ['burger-window'], d: 0.72, w: 1.6, each: 1.9, deck: false, fit: [0.9, 1.05] }, lamp: { id: 'burger-lamp', each: 1.6 }, looks: [
    { palette: P('#dcd5c8', '#c49a68', '#5f7440', '#e8b23a', '#b9b3a8', ['#c8352a', '#f2c24a', '#6b7f4a', '#4a4f52', '#f3ead8', '#b98a52', '#8a9aa0', '#5a3a28'], '#dcd5c8'), floor: 'tiles', wall: 'plain' },
    { palette: P('#ead9c0', '#8a5a38', '#b8452a', '#e8a23a', '#a8927a', ['#c8352a', '#f2c24a', '#6b7f4a', '#4a4f52', '#f3ead8', '#b98a52', '#8a9aa0', '#5a3a28'], '#ead9c0'), floor: 'tiles', wall: 'plain' },
  ] },
  turkishBakery: { packs: ['turkish'], back: ['turkish-wall-oven', 'turkish-wall-loaves'], sides: ['turkish-wall-loaves'], wallH: 2.3, floor: [['turkish-counter', 1.6, 0.8]], sparse: true, window: baskets('turkish-window'), lamp: { id: 'any-pendant', each: 1.5 }, looks: [
    { palette: P('#f4ead8', '#a8743f', '#2f8a9a', '#d8a23a', '#d0b48c', ['#c8402f', '#2f8a9a', '#d8a23a', '#f5ecd8', '#5f8a4a', '#a8582e', '#2f4a6a', '#7a4a2a'], '#f8f0e2'), floor: 'tiles', wall: 'plain' },
    { palette: P('#e8eee8', '#8f5f36', '#2f5f8a', '#e0b04a', '#c9ad86', ['#b5402f', '#2f6a8a', '#e0b04a', '#f3ead6', '#4f8a5a', '#9a5a30', '#3a4a5a', '#6a3a24'], '#f1f3ea'), floor: 'tiles', wall: 'plain' },
  ] },
  // A builder's merchant's hall: timber, machines, a barrow.
  diy: { packs: ['diy'], back: ['diy-wall-timber', 'diy-wall-power'], sides: ['diy-wall-tools', 'diy-wall-timber', 'diy-wall-power', 'diy-wall-paint'], wallH: 2.3, floor: [['diy-stand', 1.6, 0.75], ['diy-barrow', 1.6, 0.8]], pitch: [2.05, 1.6], turn: 0, window: baskets('diy-window'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#ecebe6', '#4a4d50', '#f0a020', '#2f4f7a', '#b9b6ae', ['#c8402f', '#2f6a94', '#3a3e42', '#e8e2d2', '#4f8a5a', '#d8782a', '#7a8288', '#8a5a34'], '#ecebe6'), floor: 'plain', wall: 'plain' },
  ] },
  takeaway: { ...TAKE, looks: [
    { palette: P('#f7e8d0', '#b07848', '#d8452f', '#2f7a78', '#d3c2a4', ['#d8452f', '#f2b83a', '#2f7a78', '#f7efdc', '#e87a3a', '#4a6a9a', '#7a9a4a', '#5a3a34'], '#f8ecd8'), floor: 'board', wall: 'plain' },
    { palette: P('#e2efe8', '#c49058', '#2f8a70', '#f08a4a', '#d8ceb8', ['#2f8a70', '#f08a4a', '#f2cc4a', '#f7f2e2', '#c8443a', '#5a8ab0', '#a8c05a', '#4a4a54'], '#eef4ee'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f9e3a8', '#a8683c', '#2f6aa0', '#e0483a', '#d6c09a', ['#2f6aa0', '#e0483a', '#f5efdc', '#58a068', '#f0a03a', '#7a4a8a', '#c8d060', '#3a3a44'], '#fbecc4'), floor: 'tiles', wall: 'panels' },
  ] },
  doner: { ...TAKE, back: ['take-spit', 'take-worktop', 'take-kitchen'], sides: ['take-ledge', 'take-drinks', 'take-ledge'], looks: [
    { palette: P('#f8e6c8', '#a86a3c', '#c8302a', '#2f7a4a', '#d6c4a6', ['#c8302a', '#2f7a4a', '#f2c23a', '#f7efdc', '#e8803a', '#3f6a9a', '#8a4a2a', '#5a3a3a'], '#f9ecd4'), floor: 'tiles', wall: 'plain' },
    { palette: P('#e4eef2', '#b8824e', '#2f78a8', '#f0a83a', '#d2cdbc', ['#2f78a8', '#f0a83a', '#d8483a', '#f7f3e6', '#5aa070', '#8a5a3a', '#e8c86a', '#3f3f4a'], '#f0f4f3'), floor: 'tiles', wall: 'plain' },
  ] },
  snackWall: { ...TAKE, back: ['take-hatches', 'take-hatches', 'take-kitchen'], sides: ['take-hatches', 'take-ledge'], looks: [
    { palette: P('#f8efdc', '#c8a070', '#d83a2f', '#f2c03a', '#d8d0bc', ['#d83a2f', '#f2c03a', '#f7f2e2', '#3f7ab0', '#e8803a', '#5aa060', '#8a4a2a', '#3a3a40'], '#faf2e0'), floor: 'tiles', wall: 'plain' },
  ] },
  iceCream: { ...TAKE, back: ['cafe-back', 'take-ledge-ices'], sides: ['take-ledge-ices'], bar: 'take-ice-counter', looks: [
    { palette: P('#fbe3e6', '#d8b088', '#f08aa0', '#8fd0c4', '#f0e2cc', ['#f7c8d0', '#f7ecc8', '#a8d8b0', '#8a5a3a', '#f2b04a', '#c84a5a', '#a8c8e8', '#f9f4e6'], '#fdf0ee'), floor: 'checker', wall: 'panels' },
    { palette: P('#dff0ee', '#d8b48a', '#4fb0a8', '#f8c0a0', '#ece4d2', ['#f8c0a0', '#a8d8c0', '#f7e8b8', '#c85a5a', '#8a5a3a', '#f2b84a', '#f9f4e6', '#b0a0d8'], '#edf6f4'), floor: 'tiles', wall: 'plain' },
  ] },
  wineShop: { packs: ['restaurant', 'food', 'larder', 'bar'], back: ['restaurant-wine', 'bar-shelves'], sides: ['restaurant-wine'], wallH: 2.3, floor: [['food-counter-cheese', 1.5, 0.8]], sparse: true, window: baskets('larder-window-wine'), lamp: { id: 'any-pendant', each: 1.6 }, looks: [
    { palette: P('#ecdcc2', '#7a4a2e', '#7a2434', '#d8a850', '#a87a50', ['#7a2434', '#3f5a3a', '#d8a850', '#f0e6d0', '#4a2a34', '#8a6a3a', '#5a7a6a', '#b85a3a'], '#efe2ca'), floor: 'planks', wall: 'panels' },
    { palette: P('#e0e6da', '#9a6a40', '#3f5f4a', '#c8824a', '#b99468', ['#3f5f4a', '#7a2a38', '#e0c070', '#f3ecda', '#c8824a', '#4a4a6a', '#8a9a5a', '#5a3a30'], '#e9ece0'), floor: 'board', wall: 'plain' },
  ] },
  souvenir: { packs: ['gifts'], back: ['gifts-delft', 'gifts-shirts'], sides: ['gifts-delft', 'gifts-shirts'], wallH: 2.3, floor: [['gifts-mill-table', 1.4, 0.8], ['gifts-spinner', 0.6, 0.6]], window: baskets('gifts-window-tulips'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#eaf0f4', '#b98a5a', '#2f5fa8', '#f08a2c', '#c8b49a', ['#2f5fa8', '#f08a2c', '#d83a34', '#f7f3e8', '#3f8a5a', '#f2c83a', '#7ab0d8', '#3a3a44'], '#f3f5f3'), floor: 'planks', wall: 'plain' },
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
  ] },
  toys: { packs: ['gifts'], back: ['gifts-toys'], sides: ['gifts-toys'], wallH: 2.3, floor: [['gifts-toy-table', 1.4, 0.8]], window: baskets('gifts-window-toys'), lamp: { id: 'any-pendant', each: 1.5 }, looks: [
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
    { palette: P('#e2efe8', '#c49a68', '#2f8a7a', '#f0a04a', '#d2c4a8', ['#2f8a7a', '#f0a04a', '#d84a4a', '#f7f2e4', '#4a78b0', '#e8cc5a', '#a85a8a', '#4a4a50'], '#eef5f0'), floor: 'tiles', wall: 'plain' },
  ] },
  books: { packs: ['gifts'], back: ['gifts-books'], sides: ['gifts-books'], wallH: 2.3, floor: [['gifts-book-table', 1.5, 0.85]], window: { ...baskets('gifts-window-books'), ids: ['gifts-window-books', 'gifts-window-books-b'] }, lamp: { id: 'any-pendant', each: 1.5 }, looks: [
    { palette: P('#f4e4cc', '#9a6a42', '#b5523a', '#4f8a7a', '#b98d62', ['#b5523a', '#e8b850', '#4f8a7a', '#f5ecd8', '#35566f', '#d88a5a', '#8a5a7a', '#7a8a4a'], '#f6ebd8'), floor: 'planks', wall: 'panels' },
    { palette: P('#e0e9dc', '#a87a4c', '#3f6f5a', '#e0905a', '#bf9f74', ['#3f6f5a', '#e0905a', '#f0e6d0', '#b84a3a', '#6f94a8', '#e8c260', '#8a6a8a', '#5a4a3a'], '#ebf0e4'), floor: 'planks', wall: 'plain' },
    { palette: P('#f6d98f', '#f4efe2', '#8a3a5a', '#2f7f94', '#c49b70', ['#8a3a5a', '#2f7f94', '#e8643c', '#f7efdc', '#5f9a5a', '#f2b83a', '#3f4a7a', '#c23a4a'], '#fbf4e0'), floor: 'planks', wall: 'plain' },
    { palette: P('#f1cfc4', '#5a4034', '#2f6f5c', '#e8b23c', '#a9795a', ['#c8452c', '#e8b23c', '#2f6f5c', '#f5e9d6', '#7a4a8a', '#4f8fb0', '#e88a5a', '#4a3a34'], '#f7e2d8'), floor: 'board', wall: 'panels' },
  ] },
  cards: { packs: ['gifts'], back: ['gifts-books', 'gifts-toys'], sides: ['gifts-books', 'gifts-shirts'], wallH: 2.3, floor: [['gifts-spinner', 0.6, 0.6], ['gifts-book-table', 1.5, 0.85]], window: { ...baskets('gifts-window-books'), ids: ['gifts-window-books', 'gifts-window-books-b'] }, lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#e2efe8', '#c49a68', '#2f8a7a', '#f0a04a', '#d2c4a8', ['#2f8a7a', '#f0a04a', '#d84a4a', '#f7f2e4', '#4a78b0', '#e8cc5a', '#a85a8a', '#4a4a50'], '#eef5f0'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
  ] },
  records: { packs: ['gifts'], back: ['gifts-records'], sides: ['gifts-records'], wallH: 2.3, floor: [['gifts-spinner', 0.6, 0.6]], window: baskets('gifts-window-records'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#f4e4cc', '#9a6a42', '#b5523a', '#4f8a7a', '#b98d62', ['#b5523a', '#e8b850', '#4f8a7a', '#f5ecd8', '#35566f', '#d88a5a', '#8a5a7a', '#7a8a4a'], '#f6ebd8'), floor: 'planks', wall: 'panels' },
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
  ] },
  guitars: { packs: ['sound'], back: ['sound-wall-electric', 'sound-wall-steel'], sides: ['sound-wall-steel', 'sound-wall-electric'], floor: [['sound-stands', 1.4, 0.7], ['sound-drums', 1.5, 1.2]], window: baskets('sound-window-guitars'), wallH: 2.3, lamp: { id: 'any-pendant', each: 1.7 }, sparse: true, looks: [
    { palette: P('#efe4d2', '#a8703f', '#b8402f', '#2f5a6a', '#b98d62', ['#c8352f', '#e8b83a', '#2f7a8a', '#f2ead6', '#2f4a8a', '#5a9a7a', '#d8743a', '#2a2a2e'], '#f6eddd'), floor: 'planks', wall: 'plain' },
    { palette: P('#dfe6e2', '#8a5a38', '#2f6a5a', '#d8923a', '#a87c54', ['#2f6a5a', '#d8923a', '#a83a3a', '#efe6d0', '#3f6aa0', '#7a4a8a', '#c8b04a', '#2f2f35'], '#eef1ea'), floor: 'planks', wall: 'plain' },
  ] },
  // Synthesizers, modular cases, monitors (MIDI Amsterdam, Overtoom 431).
  synths: { packs: ['synth'], back: ['synth-wall-keys', 'synth-wall-modular', 'synth-wall-studio'], sides: ['synth-wall-studio', 'synth-wall-keys', 'synth-wall-modular'], floor: [['synth-stand', 1.3, 0.7], ['synth-table', 1.5, 0.8]], window: { ...baskets('synth-window'), ids: ['synth-window', 'synth-window-modular'] }, wallH: 2.3, lamp: { id: 'any-track', each: 1.9 }, sparse: true, looks: [
    { palette: P('#e4dfd6', '#8d6a48', '#d8452f', '#2f8fa8', '#8f8a82', ['#d8452f', '#e8b83a', '#2f8fa8', '#f2ead6', '#4a5a9a', '#5aa57a', '#e07a36', '#6a4a8a'], '#ece7de'), floor: 'planks', wall: 'plain' },
    { palette: P('#c9d2d6', '#5c4a3e', '#e8923a', '#3a78b8', '#7f7a74', ['#e8923a', '#3a78b8', '#c8403a', '#efe6d0', '#3f9a84', '#e8cc4a', '#8a5a9a', '#4a5058'], '#d9e0e2'), floor: 'planks', wall: 'plain' },
  ] },
  drums: { packs: ['sound'], back: ['sound-wall-drums'], sides: ['sound-wall-drums'], floor: [['sound-drums', 1.5, 1.2]], window: { ids: ['sound-drums'], d: 1.2, w: 1.5, each: 2.2, deck: false, fit: [0.9, 1.05] }, wallH: 2.3, lamp: { id: 'any-pendant', each: 1.7 }, sparse: true, looks: [
    { palette: P('#efe4d2', '#a8703f', '#b8402f', '#2f5a6a', '#b98d62', ['#c8352f', '#e8b83a', '#2f7a8a', '#f2ead6', '#2f4a8a', '#5a9a7a', '#d8743a', '#2a2a2e'], '#f6eddd'), floor: 'planks', wall: 'plain' },
    { palette: P('#dfe6e2', '#8a5a38', '#2f6a5a', '#d8923a', '#a87c54', ['#2f6a5a', '#d8923a', '#a83a3a', '#efe6d0', '#3f6aa0', '#7a4a8a', '#c8b04a', '#2f2f35'], '#eef1ea'), floor: 'planks', wall: 'plain' },
  ] },
  violins: { packs: ['sound'], back: ['sound-wall-strings'], sides: ['sound-wall-strings', 'any-rest-picture'], floor: [], window: baskets('sound-window-strings'), wallH: 2.3, lamp: { id: 'any-pendant', each: 1.7 }, sparse: true, looks: [
    { palette: P('#efe4d2', '#a8703f', '#b8402f', '#2f5a6a', '#b98d62', ['#c8352f', '#e8b83a', '#2f7a8a', '#f2ead6', '#2f4a8a', '#5a9a7a', '#d8743a', '#2a2a2e'], '#f6eddd'), floor: 'planks', wall: 'plain' },
    { palette: P('#dfe6e2', '#8a5a38', '#2f6a5a', '#d8923a', '#a87c54', ['#2f6a5a', '#d8923a', '#a83a3a', '#efe6d0', '#3f6aa0', '#7a4a8a', '#c8b04a', '#2f2f35'], '#eef1ea'), floor: 'planks', wall: 'plain' },
  ] },
  brass: { packs: ['sound'], back: ['sound-wall-brass'], sides: ['sound-wall-brass', 'any-rest-picture'], floor: [], window: baskets('sound-window-brass'), wallH: 2.3, lamp: { id: 'any-pendant', each: 1.7 }, sparse: true, looks: [
    { palette: P('#efe4d2', '#a8703f', '#b8402f', '#2f5a6a', '#b98d62', ['#c8352f', '#e8b83a', '#2f7a8a', '#f2ead6', '#2f4a8a', '#5a9a7a', '#d8743a', '#2a2a2e'], '#f6eddd'), floor: 'planks', wall: 'plain' },
    { palette: P('#dfe6e2', '#8a5a38', '#2f6a5a', '#d8923a', '#a87c54', ['#2f6a5a', '#d8923a', '#a83a3a', '#efe6d0', '#3f6aa0', '#7a4a8a', '#c8b04a', '#2f2f35'], '#eef1ea'), floor: 'planks', wall: 'plain' },
  ] },
  // Violins, brass, a piano to try.
  instruments: { packs: ['sound'], back: ['sound-wall-strings', 'sound-wall-brass'], sides: ['sound-wall-brass', 'sound-wall-strings'], floor: [['sound-piano', 1.5, 0.95]], window: baskets('sound-window-strings'), wallH: 2.3, lamp: { id: 'any-pendant', each: 1.7 }, sparse: true, looks: [
    { palette: P('#efe4d2', '#a8703f', '#b8402f', '#2f5a6a', '#b98d62', ['#c8352f', '#e8b83a', '#2f7a8a', '#f2ead6', '#2f4a8a', '#5a9a7a', '#d8743a', '#2a2a2e'], '#f6eddd'), floor: 'planks', wall: 'plain' },
    { palette: P('#dfe6e2', '#8a5a38', '#2f6a5a', '#d8923a', '#a87c54', ['#2f6a5a', '#d8923a', '#a83a3a', '#efe6d0', '#3f6aa0', '#7a4a8a', '#c8b04a', '#2f2f35'], '#eef1ea'), floor: 'planks', wall: 'plain' },
  ] },
  pianos: { packs: ['sound'], back: ['sound-wall-strings', 'any-rest-picture'], sides: ['any-rest-picture', 'any-rest-bare'], floor: [['sound-piano', 1.5, 0.95], ['sound-keys', 1.4, 0.6]], window: { ids: ['sound-piano'], d: 0.95, w: 1.6, each: 2.6, deck: false, fit: [0.9, 1.05] }, wallH: 2.3, lamp: { id: 'any-pendant', each: 1.7 }, sparse: true, looks: [
    { palette: P('#efe4d2', '#a8703f', '#b8402f', '#2f5a6a', '#b98d62', ['#c8352f', '#e8b83a', '#2f7a8a', '#f2ead6', '#2f4a8a', '#5a9a7a', '#d8743a', '#2a2a2e'], '#f6eddd'), floor: 'planks', wall: 'plain' },
    { palette: P('#dfe6e2', '#8a5a38', '#2f6a5a', '#d8923a', '#a87c54', ['#2f6a5a', '#d8923a', '#a83a3a', '#efe6d0', '#3f6aa0', '#7a4a8a', '#c8b04a', '#2f2f35'], '#eef1ea'), floor: 'planks', wall: 'plain' },
  ] },
  // HEMA: white shelves, one product in one colour to a stretch, red headers, a bakery case.
  department: { packs: ['dept'], back: ['dept-table', 'dept-paper', 'dept-bakery', 'dept-clothes', 'dept-linen'], sides: ['dept-clothes', 'dept-basics', 'dept-table', 'dept-paper'], wallH: 2.3, floor: [['dept-trays', 1.6, 0.8], ['dept-row', 1.7, 0.75]], pitch: [2.05, 1.45], turn: 0, window: { ...baskets('dept-window'), ids: ['dept-window', 'dept-window-b'] }, lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#fbfaf8', '#f6f5f2', '#d9141e', '#e6e3dd', '#cdbb9f', ['#c9d3c4', '#e9b7a8', '#f3efe6', '#31486a', '#e6b84c', '#b9bfc4', '#8fb3c9', '#c8604a'], '#fdfcfa'), floor: 'planks', wall: 'plain' },
  ] },
  // Action, Zeeman: open cartons, bins, pallets in the aisle.
  discount: { packs: ['dept'], back: ['dept-cartons', 'dept-basics', 'dept-cartons'], sides: ['dept-cartons', 'dept-linen', 'dept-cartons', 'dept-paper'], wallH: 2.3, floor: [['dept-bins', 1.6, 0.8], ['dept-pallet', 1.6, 0.8]], pitch: [2.05, 1.45], turn: 0, window: baskets('dept-window-cheap'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#eef2f5', '#f1f3f4', '#0a62a8', '#f7f7f5', '#cfd0cd', ['#2f86c8', '#e8442e', '#f6c52f', '#57a84a', '#f1efe8', '#ef7f2f', '#7c5aa8', '#2e3a4c'], '#f6f8f9'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f6f2e4', '#f4f2ea', '#1c4c9a', '#ffd21f', '#d4cdbd', ['#ffd21f', '#1c4c9a', '#f3f0e8', '#e79aa6', '#7fae8e', '#c8473a', '#8fb6d6', '#4a4e58'], '#fbf9f1'), floor: 'tiles', wall: 'plain' },
  ] },
  // Blokker, Dille & Kamille, cookshops: pans, plates, linen, baskets.
  housewares: { packs: ['dept', 'home'], back: ['dept-pans', 'dept-table', 'dept-linen'], sides: ['dept-table', 'dept-pans', 'dept-linen'], wallH: 2.3, floor: [['dept-row-home', 1.7, 0.75], ['dept-till', 1.7, 0.75]], pitch: [2.05, 1.45], turn: 0, window: { ...baskets('dept-window'), ids: ['dept-window', 'dept-window-b'] }, lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#faf6ee', '#f3efe7', '#f07f1a', '#e9e4da', '#cdb898', ['#d8472f', '#f3ede0', '#4c8f8a', '#3c4a5a', '#f0b23c', '#8aa56a', '#c9d6da', '#b07a4c'], '#fcf8f0'), floor: 'planks', wall: 'plain' },
    { palette: P('#f1ecdf', '#c9a374', '#4e6b4a', '#e3d8c0', '#b8926a', ['#7f9a72', '#efe6d2', '#c98d4e', '#54687a', '#d8c39a', '#a9532f', '#e7d7c6', '#6a4a34'], '#f5efe1'), floor: 'planks', wall: 'panels' },
    { palette: P('#eef0ec', '#d8c2a0', '#2f4f7a', '#e4ded2', '#c9b290', ['#2f4f7a', '#f2eee4', '#d9943a', '#3a3f46', '#c8443a', '#7fa79a', '#d9cdb8', '#8a94a4'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
  ] },
  variety: { packs: ['gifts', 'dept'], back: ['dept-cartons', 'dept-table', 'gifts-toys'], sides: ['dept-table', 'gifts-toys', 'dept-paper'], wallH: 2.3, floor: [['dept-row-home', 1.7, 0.75], ['gifts-toy-table', 1.4, 0.8]], window: baskets('gifts-window-toys'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
    { palette: P('#e2efe8', '#c49a68', '#2f8a7a', '#f0a04a', '#d2c4a8', ['#2f8a7a', '#f0a04a', '#d84a4a', '#f7f2e4', '#4a78b0', '#e8cc5a', '#a85a8a', '#4a4a50'], '#eef5f0'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
  ] },
  furniture: { packs: ['home'], back: ['home-dresser', 'home-shelves'], sides: ['home-shelves', 'home-dresser'], wallH: 2.3, floor: [['home-armchairs', 1.9, 1.1], ['home-sofa', 2.0, 1.5]], window: { ids: ['home-window-chair'], d: 0.75, w: 1.6, each: 1.9, deck: false, fit: [0.85, 1.1] }, lamp: { id: 'any-pendant', each: 1.5 }, looks: [
    { palette: P('#e0e9dc', '#a87a4c', '#3f6f5a', '#e0905a', '#bf9f74', ['#3f6f5a', '#e0905a', '#f0e6d0', '#b84a3a', '#6f94a8', '#e8c260', '#8a6a8a', '#5a4a3a'], '#ebf0e4'), floor: 'planks', wall: 'plain' },
    { palette: P('#f4e4cc', '#9a6a42', '#b5523a', '#4f8a7a', '#b98d62', ['#b5523a', '#e8b850', '#4f8a7a', '#f5ecd8', '#35566f', '#d88a5a', '#8a5a7a', '#7a8a4a'], '#f6ebd8'), floor: 'planks', wall: 'panels' },
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
  ] },
  bedroom: { packs: ['home'], back: ['home-dresser', 'home-shelves'], sides: ['home-shelves'], wallH: 2.3, floor: [['home-bed', 1.7, 2.1]], window: { ids: ['home-window-chair'], d: 0.75, w: 1.6, each: 1.9, deck: false, fit: [0.85, 1.1] }, lamp: { id: 'any-pendant', each: 1.5 }, looks: [
    { palette: P('#e0e9dc', '#a87a4c', '#3f6f5a', '#e0905a', '#bf9f74', ['#3f6f5a', '#e0905a', '#f0e6d0', '#b84a3a', '#6f94a8', '#e8c260', '#8a6a8a', '#5a4a3a'], '#ebf0e4'), floor: 'planks', wall: 'plain' },
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
  ] },
  lighting: { packs: ['lamps'], back: ['lamps-wall-tables', 'lamps-wall-sconces'], sides: ['lamps-wall-sconces', 'lamps-wall-tables'], wallH: 2.3, floor: [['lamps-steps', 1.6, 0.95], ['lamps-standing', 1.6, 0.75]], turn: 0.1, window: baskets('lamps-window'), lamp: { id: 'lamps-cluster-a', alt: 'lamps-cluster-b', each: 1.25 }, looks: [
    { palette: P('#f4e4cc', '#9a6a42', '#b5523a', '#4f8a7a', '#b98d62', ['#b5523a', '#e8b850', '#4f8a7a', '#f5ecd8', '#35566f', '#d88a5a', '#8a5a7a', '#7a8a4a'], '#f4e4cc'), floor: 'planks', wall: 'panels' },
    { palette: P('#e0e9dc', '#a87a4c', '#3f6f5a', '#e0905a', '#bf9f74', ['#3f6f5a', '#e0905a', '#f0e6d0', '#b84a3a', '#6f94a8', '#e8c260', '#8a6a8a', '#5a4a3a'], '#e0e9dc'), floor: 'planks', wall: 'plain' },
  ] },
  hardware: { packs: ['diy'], back: ['diy-wall-tools', 'diy-wall-iron'], sides: ['diy-wall-brooms', 'diy-wall-power', 'diy-wall-iron', 'diy-wall-tools'], wallH: 2.3, floor: [['diy-stand', 1.6, 0.75]], turn: 0, window: baskets('diy-window'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
  ] },
  laundry: { packs: ['home', 'salon'], back: ['home-washers'], sides: ['home-laundry-rail', 'home-washers'], wallH: 2.3, floor: [['salon-desk', 1.4, 0.6]], window: { ids: ['salon-window'], d: 0.5, w: 1.6, each: 1.9, deck: false, fit: [0.85, 1.1] }, lamp: { id: 'any-pendant', each: 1.5 }, sparse: true, looks: [
    { palette: P('#e2efe8', '#c49a68', '#2f8a7a', '#f0a04a', '#d2c4a8', ['#2f8a7a', '#f0a04a', '#d84a4a', '#f7f2e4', '#4a78b0', '#e8cc5a', '#a85a8a', '#4a4a50'], '#eef5f0'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
  ] },
  jeweller: { packs: ['show'], back: ['show-niches'], sides: ['show-niches'], wallH: 2.3, floor: [['show-vitrine', 1.5, 0.6]], window: baskets('show-window-jewels'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#f0dcc8', '#7a4c34', '#2f4a5c', '#d8b0a0', '#b08a62', ['#c8443a', '#3f7ab0', '#4f9a6a', '#f5ecdc', '#e8b040', '#8a4a9a', '#e88a9a', '#3a3a44'], '#f3e2d2'), floor: 'planks', wall: 'panels' },
    { palette: P('#eedfe6', '#8a5a48', '#7a3a5a', '#e0b060', '#c2a48a', ['#7a3a5a', '#e0b060', '#3f8a8a', '#f5ecdf', '#d8604a', '#5a6aa0', '#a8b86a', '#4a3a3a'], '#f4e9ee'), floor: 'board', wall: 'panels' },
  ] },
  optician: { packs: ['show'], back: ['show-frames'], sides: ['show-frames'], wallH: 2.3, floor: [['show-fit-table', 1.3, 1.5]], window: baskets('show-window-frames'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
    { palette: P('#e0e9dc', '#a87a4c', '#3f6f5a', '#e0905a', '#bf9f74', ['#3f6f5a', '#e0905a', '#f0e6d0', '#b84a3a', '#6f94a8', '#e8c260', '#8a6a8a', '#5a4a3a'], '#ebf0e4'), floor: 'planks', wall: 'plain' },
  ] },
  phone: { packs: ['show'], back: ['show-phones', 'show-screens'], sides: ['show-phones'], wallH: 2.3, floor: [['show-phone-table', 1.6, 0.8]], window: baskets('show-window-phones'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
    { palette: P('#e2efe8', '#c49a68', '#2f8a7a', '#f0a04a', '#d2c4a8', ['#2f8a7a', '#f0a04a', '#d84a4a', '#f7f2e4', '#4a78b0', '#e8cc5a', '#a85a8a', '#4a4a50'], '#eef5f0'), floor: 'tiles', wall: 'plain' },
  ] },
  // KPN, Odido, Vodafone: the network's own white shop, not a wall of phone cases.
  telecom: { packs: ['telco'], back: ['telco-wall-screen', 'telco-wall-plain'], sides: ['telco-wall-plain', 'telco-wall-screen'], wallH: 2.3, floor: [['telco-table', 1.8, 0.8], ['telco-desk', 1.9, 1.5]], pitch: [2.4, 1.7], window: { ids: ['telco-window'], d: 0.5, w: 1.6, each: 2.4, deck: true, fit: [0.85, 1.1] }, lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#f4f6f7', '#d9b98c', '#2fa36b', '#f2f4f4', '#d5d8da', ['#2fa36b', '#3f6fc0', '#f0b43a', '#e8584a', '#6a55b0', '#3fb0b8', '#e889b0', '#40444c'], '#ffffff'), floor: 'plain', wall: 'plain' },
  ] },
  electronics: { packs: ['show', 'home'], back: ['show-screens', 'show-phones'], sides: ['show-screens', 'show-phones'], wallH: 2.3, floor: [['show-phone-table', 1.6, 0.8]], window: baskets('show-window-phones'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
  ] },
  gallery: { packs: ['show'], back: ['show-art-big', 'show-art-pair', 'show-art-wide'], sides: ['show-art-wide', 'show-art-big', 'show-art-pair'], wallH: 2.3, floor: [['show-sculpture', 0.6, 0.6]], window: { ids: ['show-window-art'], d: 0.5, w: 1.6, each: 1.9, deck: false, fit: [0.85, 1.1] }, lamp: { id: 'any-track', each: 1.9 }, sparse: true, looks: [
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
  ] },
  arcade: { packs: ['show'], back: ['show-slots'], sides: ['show-slots'], wallH: 2.3, floor: [['show-sculpture', 0.6, 0.6]], window: { ids: ['show-window-lucky'], d: 0.5, w: 1.6, each: 1.9, deck: false, fit: [0.85, 1.1] }, lamp: { id: 'any-pendant', each: 1.5 }, sparse: true, looks: [
    { palette: P('#eedfe6', '#8a5a48', '#7a3a5a', '#e0b060', '#c2a48a', ['#7a3a5a', '#e0b060', '#3f8a8a', '#f5ecdf', '#d8604a', '#5a6aa0', '#a8b86a', '#4a3a3a'], '#f4e9ee'), floor: 'board', wall: 'panels' },
  ] },
  bikes: { packs: ['wheels'], back: ['wheels-bench', 'wheels-parts'], sides: ['wheels-parts', 'wheels-bench'], wallH: 2.3, floor: [['wheels-row', 2.1, 1.5], ['wheels-stand', 1.6, 0.8]], window: { ids: ['wheels-window-bikes'], d: 0.6, w: 1.8, each: 1.9, deck: false, fit: [0.85, 1.1] }, lamp: { id: 'any-track', each: 1.9 }, pitch: [2.2, 1.6], looks: [
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
    { palette: P('#e2efe8', '#c49a68', '#2f8a7a', '#f0a04a', '#d2c4a8', ['#2f8a7a', '#f0a04a', '#d84a4a', '#f7f2e4', '#4a78b0', '#e8cc5a', '#a85a8a', '#4a4a50'], '#eef5f0'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f4e4cc', '#9a6a42', '#b5523a', '#4f8a7a', '#b98d62', ['#b5523a', '#e8b850', '#4f8a7a', '#f5ecd8', '#35566f', '#d88a5a', '#8a5a7a', '#7a8a4a'], '#f6ebd8'), floor: 'planks', wall: 'panels' },
  ] },
  garage: { packs: ['wheels'], back: ['wheels-bench', 'wheels-tyres'], sides: ['wheels-tyres', 'wheels-bench'], wallH: 2.3, floor: [['wheels-car', 2.0, 3.0]], window: { ids: [], d: 0.1, w: 1, each: 1.9, deck: false }, lamp: { id: 'any-track', each: 1.9 }, pitch: [2.4, 2.9], looks: [
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
  ] },
  gym: { packs: ['wheels'], back: ['wheels-dumbbells'], sides: ['wheels-dumbbells'], wallH: 2.3, floor: [['wheels-treadmill', 0.95, 1.9], ['wheels-spin', 1.5, 1.2]], window: { ids: ['wheels-window-gym'], d: 0.7, w: 1.6, each: 1.9, deck: false, fit: [0.85, 1.1] }, lamp: { id: 'any-track', each: 1.9 }, pitch: [1.7, 1.8], looks: [
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
    { palette: P('#e2efe8', '#c49a68', '#2f8a7a', '#f0a04a', '#d2c4a8', ['#2f8a7a', '#f0a04a', '#d84a4a', '#f7f2e4', '#4a78b0', '#e8cc5a', '#a85a8a', '#4a4a50'], '#eef5f0'), floor: 'tiles', wall: 'plain' },
  ] },
  florist: { packs: ['care'], back: ['care-flowers', 'care-plants'], sides: ['care-flowers', 'care-plants'], wallH: 2.3, floor: [['care-bouquet-table', 1.6, 0.8]], window: baskets('care-window-flowers'), lamp: { id: 'any-pendant', each: 1.5 }, looks: [
    { palette: P('#e0e9dc', '#a87a4c', '#3f6f5a', '#e0905a', '#bf9f74', ['#3f6f5a', '#e0905a', '#f0e6d0', '#b84a3a', '#6f94a8', '#e8c260', '#8a6a8a', '#5a4a3a'], '#ebf0e4'), floor: 'planks', wall: 'plain' },
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
  ] },
  petShop: { packs: ['pets', 'care'], back: ['pets-wall-leads', 'pets-wall-tank'], sides: ['care-pet-food', 'pets-wall-leads'], wallH: 2.3, floor: [['pets-beds', 1.5, 0.95], ['pets-tree', 0.8, 0.6]], turn: 0.2, window: baskets('pets-window'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#e2efe8', '#c49a68', '#2f8a7a', '#f0a04a', '#d2c4a8', ['#2f8a7a', '#f0a04a', '#d84a4a', '#f7f2e4', '#4a78b0', '#e8cc5a', '#a85a8a', '#4a4a50'], '#eef5f0'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
  ] },
  pharmacy: { packs: ['care', 'salon'], back: ['care-drawers'], sides: ['care-packs', 'care-drawers'], wallH: 2.3, floor: [['care-cross-counter', 1.7, 0.7]], window: { ids: ['salon-window'], d: 0.5, w: 1.6, each: 1.9, deck: false, fit: [0.85, 1.1] }, lamp: { id: 'any-track', each: 1.9 }, sparse: true, looks: [
    { palette: P('#e2efe8', '#c49a68', '#2f8a7a', '#f0a04a', '#d2c4a8', ['#2f8a7a', '#f0a04a', '#d84a4a', '#f7f2e4', '#4a78b0', '#e8cc5a', '#a85a8a', '#4a4a50'], '#eef5f0'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
  ] },
  drugstore: { packs: ['care', 'salon'], back: ['care-packs', 'salon-products'], sides: ['care-packs', 'salon-products'], wallH: 2.3, floor: [['care-gondola', 1.5, 0.75], ['care-counter', 1.7, 0.7]], window: baskets('care-window-few'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#e2efe8', '#c49a68', '#2f8a7a', '#f0a04a', '#d2c4a8', ['#2f8a7a', '#f0a04a', '#d84a4a', '#f7f2e4', '#4a78b0', '#e8cc5a', '#a85a8a', '#4a4a50'], '#eef5f0'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
  ] },
  tailor: { packs: ['care', 'fashion'], back: ['care-threads', 'fashion-rail'], sides: ['care-threads', 'fashion-rail'], wallH: 2.3, floor: [['care-sewing', 1.4, 1.4]], window: { ids: ['a', 'b', 'c', 'd'].map(k => `fashion-figure-${k}`), d: 0.6, w: 0.95, each: 1.3, deck: true, figures: true }, lamp: { id: 'any-pendant', each: 1.5 }, looks: [
    { palette: P('#f4e4cc', '#9a6a42', '#b5523a', '#4f8a7a', '#b98d62', ['#b5523a', '#e8b850', '#4f8a7a', '#f5ecd8', '#35566f', '#d88a5a', '#8a5a7a', '#7a8a4a'], '#f6ebd8'), floor: 'planks', wall: 'panels' },
    { palette: P('#e0e9dc', '#a87a4c', '#3f6f5a', '#e0905a', '#bf9f74', ['#3f6f5a', '#e0905a', '#f0e6d0', '#b84a3a', '#6f94a8', '#e8c260', '#8a6a8a', '#5a4a3a'], '#ebf0e4'), floor: 'planks', wall: 'plain' },
  ] },
  tattoo: { packs: ['care', 'salon'], back: ['care-flash', 'salon-products'], sides: ['care-flash'], wallH: 2.3, floor: [['salon-bed', 1.9, 0.75], ['salon-desk', 1.4, 0.6]], window: { ids: ['salon-window'], d: 0.5, w: 1.6, each: 1.9, deck: false, fit: [0.85, 1.1] }, lamp: { id: 'any-pendant', each: 1.5 }, looks: [
    { palette: P('#f4e4cc', '#9a6a42', '#b5523a', '#4f8a7a', '#b98d62', ['#b5523a', '#e8b850', '#4f8a7a', '#f5ecd8', '#35566f', '#d88a5a', '#8a5a7a', '#7a8a4a'], '#f6ebd8'), floor: 'planks', wall: 'panels' },
    { palette: P('#eedfe6', '#8a5a48', '#7a3a5a', '#e0b060', '#c2a48a', ['#7a3a5a', '#e0b060', '#3f8a8a', '#f5ecdf', '#d8604a', '#5a6aa0', '#a8b86a', '#4a3a3a'], '#f4e9ee'), floor: 'board', wall: 'panels' },
  ] },
  // Dim and brown, green or oxblood: dark boards, low lamps, old sofas (David 2026-12-27: "coffeeshops are darker/danker here generally").
  coffeeshop: { packs: ['weed', 'office', 'cafe', 'bar'], back: ['weed-wall-menu', 'weed-wall-neon'], sides: ['office-sofa', 'weed-wall-neon'], wallH: 2.3, floor: [['cafe-table', 1.5, 0.75]], turn: 0.4, bar: 'weed-counter', window: { ids: ['weed-window'], d: 0.55, w: 1.6, each: 2.2, deck: true, fit: [0.85, 1.1] }, lamp: { id: 'bar-globe', each: 1.7 }, looks: [
    { palette: P('#2f3f34', '#4a2f1e', '#6a4a24', '#c98a34', '#4e3624', ['#3f6a48', '#c98a34', '#cdbb92', '#8a3428', '#4a6472', '#b8923a', '#5f4a66', '#3a2c22'], '#354638'), floor: 'planks', wall: 'panels' },
    { palette: P('#54302a', '#38221a', '#3f4f34', '#d08a3a', '#46301f', ['#8a3a2a', '#c8943c', '#3f6a54', '#cbb88e', '#35485a', '#a8602e', '#5f3f58', '#5a6434'], '#5c362e'), floor: 'planks', wall: 'panels' },
    { palette: P('#6b5230', '#3a2618', '#7a2c26', '#4f7a4a', '#4a3322', ['#7a2c26', '#b8862f', '#4f7a4a', '#c8b484', '#3f5262', '#9a5a2a', '#4f3a5a', '#33291f'], '#735937'), floor: 'planks', wall: 'plain' },
  ] },
  smartshop: { packs: ['smoke', 'brew'], back: ['smoke-wall-smart'], sides: ['smoke-wall-smart', 'brew-wall-drawers'], wallH: 2.3, floor: [['brew-counter', 1.6, 0.7]], sparse: true, window: baskets('smoke-window-smart'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#e4efdc', '#b98a5a', '#4a8f4a', '#8a5aa0', '#c8b08a', ['#4a8f4a', '#8a5aa0', '#e8b83a', '#f4f0e0', '#d8502e', '#3f8a94', '#a8c85a', '#4a3a5a'], '#eff4e8'), floor: 'planks', wall: 'panels' },
    { palette: P('#ece4f2', '#8a6248', '#7a4a9a', '#58a86a', '#b89a80', ['#7a4a9a', '#58a86a', '#f0c04a', '#f6f0e6', '#e0684a', '#4a9aa0', '#c890d0', '#3a4a3a'], '#f3eef6'), floor: 'board', wall: 'plain' },
  ] },
  tobacco: { packs: ['smoke', 'gifts'], back: ['smoke-wall-packs', 'smoke-wall-humidor'], sides: ['smoke-wall-humidor', 'smoke-wall-packs'], wallH: 2.3, floor: [['gifts-spinner', 0.6, 0.6]], window: baskets('smoke-window-cigars'), lamp: { id: 'any-track', each: 1.9 }, looks: [
    { palette: P('#f4e4cc', '#9a6a42', '#b5523a', '#4f8a7a', '#b98d62', ['#b5523a', '#e8b850', '#4f8a7a', '#f5ecd8', '#35566f', '#d88a5a', '#8a5a7a', '#7a8a4a'], '#f6ebd8'), floor: 'planks', wall: 'panels' },
    { palette: P('#e2efe8', '#c49a68', '#2f8a7a', '#f0a04a', '#d2c4a8', ['#2f8a7a', '#f0a04a', '#d84a4a', '#f7f2e4', '#4a78b0', '#e8cc5a', '#a85a8a', '#4a4a50'], '#eef5f0'), floor: 'tiles', wall: 'plain' },
  ] },
  redLight: { packs: ['care'], back: ['care-curtain'], sides: ['care-curtain'], wallH: 2.3, floor: [['care-stool', 0.9, 0.9]], window: { ids: [], d: 0.1, w: 1, each: 1.9, deck: false }, lamp: { id: 'care-red-lamp', each: 1.4 }, sparse: true, looks: [
    { palette: P('#e8a8a0', '#8a3a34', '#b8283a', '#e0b060', '#a8584a', ['#7a3a5a', '#e0b060', '#3f8a8a', '#f5ecdf', '#d8604a', '#5a6aa0', '#a8b86a', '#4a3a3a'], '#f4e9ee'), floor: 'board', wall: 'panels' },
  ] },
  vacant: { packs: ['care'], back: ['care-bare'], sides: ['care-bare'], wallH: 2.3, floor: [['care-ladder', 1.6, 1.0]], window: { ids: [], d: 0.1, w: 1, each: 1.9, deck: false }, lamp: { id: 'any-pendant', each: 2.6 }, sparse: true, looks: [
    { palette: P('#f2f1ec', '#d8c2a0', '#2f4f7a', '#e8a03a', '#d5d0c6', ['#2f4f7a', '#e8a03a', '#c8443a', '#f7f3ea', '#4f9a8a', '#e8b8a0', '#8a94b0', '#3a3a40'], '#f7f6f1'), floor: 'tiles', wall: 'plain' },
  ] },
  // A playroom, not a toy shop (Fantasieland, Overtoom 215).
  daycare: { packs: ['play'], back: ['play-wall-drawings', 'play-wall-kitchen', 'play-wall-coats'], sides: ['play-wall-coats', 'play-wall-drawings'], wallH: 2.3, floor: [['play-table', 1.4, 1.4], ['play-mat', 1.4, 1.1]], turn: 0.1, window: baskets('play-window'), lamp: { id: 'any-pendant', each: 1.5 }, looks: [
    { palette: P('#f3ead6', '#b98552', '#d8502f', '#2f7f94', '#cbb089', ['#d8502f', '#f2b83a', '#2f7f94', '#f7efdc', '#5a9a5a', '#e8885a', '#7a5a9a', '#3a4a6a'], '#f8f0e0'), floor: 'planks', wall: 'plain' },
    { palette: P('#e2efe8', '#c49a68', '#2f8a7a', '#f0a04a', '#d2c4a8', ['#2f8a7a', '#f0a04a', '#d84a4a', '#f7f2e4', '#4a78b0', '#e8cc5a', '#a85a8a', '#4a4a50'], '#eef5f0'), floor: 'tiles', wall: 'plain' },
  ] },
} satisfies Record<string, Plan>;
export type Kind = keyof typeof PLAN_LIST;
export const PLANS: Readonly<Record<Kind, Plan>> = PLAN_LIST;
