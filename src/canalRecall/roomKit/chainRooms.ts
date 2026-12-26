/**
 * A chain everyone knows sells its own goods in its own colours. A room was picked from the chain's trade and a look by the
 * shop's seed, so Lidl's fridges were green in one street and orange in the next, and a HEMA shelved teddy bears (David
 * 2026-12-22). The colours are the chains' own (retailChains.gen.ts, retailTemplates.ts; chainRooms.test.ts compares them).
 */
import type { Kind } from './plans.js';

export type ChainRoom = { kind?: Kind; /** Which of the kind's looks. */ look?: number; accent?: string; accent2?: string; wall?: string; fixture?: string };
const c = (accent: string, accent2?: string, more: ChainRoom = {}): ChainRoom => ({ accent, ...(accent2 ? { accent2 } : {}), ...more });

const each = (kind: Kind, ...keys: string[]): Record<string, ChainRoom> => Object.fromEntries(keys.map(k => [k, { kind }]));

export const CHAIN_ROOMS: Readonly<Record<string, ChainRoom>> = {
  hema: { kind: 'department', look: 0 },
  action: { kind: 'discount', look: 0 }, zeeman: { kind: 'discount', look: 1 }, 'big-bazar': { kind: 'discount', look: 0 }, 'so-low': { kind: 'discount', look: 0 },
  blokker: { kind: 'housewares', look: 0 }, 'dille-and-kamille': { kind: 'housewares', look: 1 }, 'dille-kamille': { kind: 'housewares', look: 1 }, dille: { kind: 'housewares', look: 1 }, duikelman: { kind: 'housewares', look: 2 },
  ah: c('#3aa0e0', '#f07d1a', { kind: 'albertHeijn', look: 0 }), 'albert-heijn': c('#3aa0e0', '#f07d1a', { kind: 'albertHeijn', look: 0 }), jumbo: c('#ffcc00', '#2a2a28', { kind: 'supermarket', look: 0, wall: '#f7f3e6' }), dirk: c('#e30613', '#f4f2ee', { kind: 'supermarket', look: 0, wall: '#f6f3f0' }),
  lidl: c('#0050aa', '#fff000', { kind: 'discounter', look: 0, wall: '#f1f3f6' }), aldi: c('#00005f', '#1d6fb8', { kind: 'discounter', look: 0, wall: '#f1f3f6' }), vomar: c('#d9262e', '#ffffff', { kind: 'supermarket', look: 0 }), dekamarkt: c('#e01010', '#ffffff', { kind: 'supermarket', look: 0 }), plus: c('#70b010', '#ffffff', { kind: 'supermarket', look: 0 }),
  'spar-city': c('#e00030', '#2f7a44', { kind: 'supermarket', look: 0 }), spar: c('#e00030', '#2f7a44', { kind: 'supermarket', look: 0 }), ekoplaza: c('#702080', '#7fa052', { kind: 'organicShop', look: 0, wall: '#f4efe2', fixture: '#c49a68' }), 'ekoplaza-foodmarqt': c('#702080', '#7fa052', { kind: 'organicShop', look: 0, wall: '#f4efe2', fixture: '#c49a68' }), odin: c('#3f6f3a', '#d8a03c', { kind: 'organicShop', look: 0, wall: '#f4efe2', fixture: '#c49a68' }),
  kruidvat: c('#e3061f', '#ffffff', { look: 1, wall: '#f7f5f3', fixture: '#f1efec' }), etos: c('#0b4f9c', '#dfeaf2', { look: 1, wall: '#f5f7f8', fixture: '#eef0f0' }), 'holland-barrett': c('#005040', '#d9e2c8', { kind: 'drugstore', look: 0, wall: '#f3f1e6' }), 'holland-and-barrett': c('#005040', '#d9e2c8', { kind: 'drugstore', look: 0, wall: '#f3f1e6' }),
  benu: c('#103070', '#dfe6ee', { look: 1 }), 'service-apotheek': c('#002050', '#dfeaee', { look: 1 }),
  gamma: c('#003878', '#f2f2f0', { kind: 'diy' }), praxis: c('#f4c818', '#3a3e42', { kind: 'diy' }), 'praxis-city': c('#f4c818', '#3a3e42', { kind: 'diy' }), karwei: { kind: 'diy' }, bouwmaat: { kind: 'diy' }, pontmeyer: { kind: 'diy' },
  starbucks: c('#00704a', '#8a7258', { kind: 'cafe', look: 0, wall: '#c9b394', fixture: '#5a3a26' }), ijscuypje: c('#3c6cc4', '#dbe8f4', { kind: 'iceCream', look: 1, wall: '#f4f7f8', fixture: '#f3f2ee' }),
  mcdonalds: { kind: 'burgerBar', look: 0 }, 'burger-king': { kind: 'burgerBar', look: 1 }, kfc: { kind: 'burgerBar', look: 1 },
  kpn: c('#00b140', '#ffffff', { kind: 'telecom' }), vodafone: c('#e01020', '#f2f4f4', { kind: 'telecom' }), odido: c('#45484c', '#3f6fc0', { kind: 'telecom' }),
  mediamarkt: { kind: 'electronics', look: 0, accent: '#d02020', accent2: '#3a3a40' }, decathlon: { kind: 'sports', look: 0 },
  // Filed under a trade whose goods they don't sell.
  'simon-meijssen': { kind: 'bakery' }, huisartsenpraktijk: { kind: 'practice' }, 'de-japanner': { kind: 'japanese' }, wagamama: { kind: 'japanese' },
  // The rows filed as a deli that sell one thing (OSM shop=tea, coffee, spices, health_food, 2026-12-22).
  ...each('teaShop', 'simon-levelt', 'simon-l-velt', 'tea', 't-zonnetje', 'formocha', 'het-kleinste-huis', 't-s-tea-bar', 'teahouse', 'jacob-hooy', 'de-peperbol', 'de-volkskruidentuin'),
  ...each('roastery', 'badeta-koffiebranders', 'coffee-roasters', 'koffie-van-kees', 'het-koffie-cultuur-centrum', 'harar-coffee', 'pipes-beans'),
  ...each('cheeseShop', 'gewoon-kaas', 'de-kaaswaag'), ...each('greengrocer', 'meer-asperges', 'stadsboerderij-osdorp'), ...each('fishmonger', 'frank-s-smoke-house'), ...each('grocery', 'delicious-food'), ...each('indian', 'delhi-indian'), ...each('asian', 'solo-asli', 'kokkita'),
};
