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
  /** At the glass: modules in turn, their depth; `deck` lifts them to the sill, `each` is the room one takes. */
  window: { ids: readonly string[]; d: number; w: number; each: number; deck: boolean; figures?: boolean; fit?: readonly [number, number] };
  lamp: { id: string; each: number };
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
  brownBar: { ...BROWN, looks: [
    { palette: P('#e9cf9f', '#7a4826', '#9c3a2a', '#d9a441', '#9c6c42', ['#8c2f2a', '#d9a441', '#3f6a4a', '#5a7f94', '#ead9b4', '#b5652f', '#5a3a24', '#2f4a68'], '#ecd5a8'), floor: 'planks', wall: 'plain' },
    { palette: P('#e3d6b4', '#6b4128', '#35603f', '#c8923a', '#a57a50', ['#35603f', '#c8923a', '#a03c2c', '#ece0c0', '#6a8a9a', '#7a4a2a', '#d8b45a', '#5a2a30'], '#e6dab8'), floor: 'planks', wall: 'panels' },
    { palette: P('#f0d2b0', '#8a5530', '#2f4f7a', '#d8903a', '#a8794c', ['#b8442f', '#d8903a', '#2f4f7a', '#f0e2c4', '#5f8a6a', '#8a4a2a', '#e0b85a', '#4a2a34'], '#f1d8b8'), floor: 'board', wall: 'panels' },
  ] },
  cocktailBar: { ...BROWN, floor: BARE.floor, window: BARE.window, looks: [
    { palette: P('#d6e2dc', '#6a4a3a', '#1f7a72', '#e86a5a', '#8a6a54', ['#e86a5a', '#1f7a72', '#f0c04a', '#8a5ac0', '#f3ead8', '#3f8fc0', '#d8843a', '#b03a6a'], '#d9e6df'), floor: 'board', wall: 'panels' },
    { palette: P('#f3d3cc', '#8a5a44', '#b8386a', '#f0a03c', '#a87a5c', ['#b8386a', '#f0a03c', '#2f8a9a', '#f7ecdc', '#6a4a9a', '#58a06a', '#e8643c', '#2f4a7a'], '#f6dcd4'), floor: 'tiles', wall: 'plain' },
  ] },
  queerBar: { ...BROWN, looks: [
    { palette: P('#f8dbe6', '#8a5a44', '#d8407a', '#3f9ad0', '#b58a68', ['#e8413a', '#f08a2c', '#f6d23a', '#3fa85a', '#3f7ad8', '#8a4ac0', '#f7ecdc', '#f08ab8'], '#fae4ec'), floor: 'planks', wall: 'plain' },
  ] },
} satisfies Record<string, Plan>;
export type Kind = keyof typeof PLAN_LIST;
export const PLANS: Readonly<Record<Kind, Plan>> = PLAN_LIST;
