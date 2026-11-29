// Hand-tuned storefronts for notable businesses, one spec each, read off their panorama crops
// (scripts/storefronts/: candidates -> build-refs -> contact-sheet). Keys are reference slugs
// (storefrontWalls.generated.ts). `null` marks a reference checked and skipped: the crop shows
// the wrong wall, or the business has no street frontage of its own.
import type { StorefrontSpec } from './storefronts.js';

const WHITE = '#ece8de', CREAM = '#efe9d6', BLACK = '#1e1e1f', DARK = '#3b3d40', RED = '#c8321f', GREEN = '#2f6b47';

export const STOREFRONT_SPECS: Record<string, StorefrontSpec | null> = {
  // --- Sheet 00 ---
  'a-fushion-42477': { name: 'A-Fusion', frame: '#3a3d40', wall: '#c8c4b8', fascia: '#c8c4b8', fasciaH: 0.4, text: '', span: [5.2, 13.0], bays: 'W D:1.6 W', grid: [2, 1], signs: [{ text: 'A-FUSION', x: [10.9, 12.9], z: [0.9, 1.4], letters: '#f2f0ea' }], heightM: 4.2 },
  'a-sentimento-pizza-33537': null,
  // r25-i 2026-11-29: business gone (now Orloff); shop-templates.json (OSM 2026-11-14) still draws its eatery template with the old name.
  'a-tavola-81149': null,
  'a-volo-72841': { name: 'A Volo', frame: '#e8e6e0', wall: '#e8e6e0', fascia: '#e8e6e0', fasciaH: 0.35, text: '', span: [0, 4.1], bays: 'D:1.0 W', transom: true, terrace: true, heightM: 4.0 },
  'aaltje-54926': { name: 'Aaltje', frame: '#2f4a36', wall: '#8a5a44', plinth: '#8a5a44', fascia: false, text: '', span: [0.5, 7.7], bays: 'D:0.9 B:1.3 C:2.0 B:1.4 d:1.0', doorHex: '#2f4a36', signs: [{ text: '', x: [1.6, 2.8], z: [0.05, 2.5], letters: '#3f6a4a', board: '#3f6a4a' }, { text: '', x: [4.9, 6.2], z: [0.05, 2.5], letters: '#3f6a4a', board: '#3f6a4a' }], plants: true, heightM: 3.4 },
  'abyssinia-49625': { name: 'Abyssinia', frame: '#3a2a22', wall: '#3a2a22', plinth: '#1d1d1f', fascia: '#e9dcc4', fasciaH: 0.85, text: 'ABYSSINIA', textAt: [0.6, 4.2], letters: '#4a3020', pattern: [{ kind: 'zebra', a: '#e9dcc4', b: '#6a4a30', on: 'fascia' }, { kind: 'zebra', a: '#1d1d1f', b: '#f2efe8', on: 'plinth' }], span: [0.3, 9.0], bays: 'W:3.4 P W W:1.6 B:0.4 D:0.8', banner: { hex: '#2a1f1a', text: 'AFRIKAANS ART-CAFE', letters: '#f2efe8' }, sign: 'square', signHex: '#f2efe8', plants: true, heightM: 4.5 },
  'afhaalcentrum-terang-boelan-65034': { name: 'Terang Boelan', frame: '#4a2a1c', wall: '#4a2a1c', doorHex: '#7a3a24', fascia: '#3a2a22', fasciaH: 0.35, text: '', span: [1.8, 6.6], bays: 'W D:0.9', transom: true, awning: 'flat', awningHex: '#6a6a68', signs: [{ text: 'TERANG BOELAN', x: [2.3, 5.0], z: [1.0, 1.4], letters: '#f2f0ea' }], sign: 'square', signHex: '#e3b020', signAt: 'right', heightM: 4.2 },
  'akitsu-69827': { name: 'Akitsu', frame: '#ecebe6', wall: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.5, text: '', span: [0, 4.8], bays: 'P:0.3 W P:0.3 W P:0.3', grid: [2, 2], heightM: 4.0 },
  'al-argentino-65689': { name: 'Al Argentino', frame: '#2a2c2e', wall: '#3a3c40', fascia: '#2a2c2e', fasciaH: 0.35, text: 'AL ARGENTINO', letters: '#c8282a', shift: -1.3, span: [1.3, 6.3], bays: 'W D:0.6 d:0.6', sign: 'round', signHex: '#c8282a', signAt: 'left', heightM: 2.9 },
  // r25-i 2026-11-29: business gone (now Jammou); shop-templates.json (OSM 2026-11-14) still draws its eatery template with the old name.
  'al-basha-47236': null,
  'alberto-pozzetto-private-dining-56811': null,
  'albina-10961': { name: 'Albina', frame: '#3d454c', wall: '#3d454c', fascia: '#3d454c', fasciaH: 0.8, text: '', span: [0, 10.8], bays: 'W:2.0 D:0.8 W:1.4 B:0.4 d:0.7 B:0.4 D:0.7 W:1.6 W', transom: true, grid: [2, 1], plants: true, heightM: 4.4 },
  'ali-ocakbas-78972': { name: 'Ali Ocakbasi', frame: '#e8e2cc', wall: '#e8e2cc', plinth: '#e8e2cc', fascia: '#e8e2cc', fasciaH: 0.5, text: '', span: [5.8, 9.4], bays: 'P:0.4 W P:0.4', windows: 'arched', sign: 'square', signHex: '#c8282a', signAt: 'left', lanterns: false, heightM: 5.2 },
  // r25-i 2026-11-29, newest panorama: board reads SUSHI & RAMEN, 4 m, no terrace.
  'ama-sushi-ramen-35932': { name: 'Sushi & Ramen', frame: '#ecebe6', doorHex: '#ecebe6', wall: '#ecebe6', fascia: '#d8d8d4', text: 'SUSHI & RAMEN', letters: '#c8282a', span: [0, 5], bays: 'W:0.9 C:1.8 W:1.0 d:0.9', transom: true, heightM: 4 },
  'amra-74506': { name: 'Amra', frame: '#2a3550', doorHex: '#2a3550', wall: '#6a7076', plinth: '#6a7076', fascia: '#6a7076', fasciaH: 0.6, text: '', span: [0, 7.4], bays: 'B:0.4 W:1.4 D:0.8 B:0.4 W:1.1 B:0.8 W:1.1 B:0.5 d:0.6', grid: [1, 2], awning: 'flat', awningHex: '#4a4c4e', sign: 'round', signHex: '#2f7a3a', signAt: 'right', heightM: 4.4 },
  'aneka-rasa-71504': { name: 'Aneka Rasa', frame: '#e8e2cc', wall: '#b8b4ac', fascia: false, text: '', span: [0.3, 9.5], bays: 'B:0.6 d:0.9 B:0.3 W:2.2 B:0.6 W:0.8 B:0.3 D:0.9 B:0.3 W:0.9 B', transom: true, signs: [{ text: 'ANEKA RASA', x: [4.9, 9.4], z: [4.4, 5.1], letters: '#2f6a3a', board: '#e3e0d8' }], heightM: 4.6 },
  // Sheet 01.
  // r25-i 2026-11-29, newest panorama: dark frame, brick wall, red flat ANJAPPAR awning at shop height (was a 5.8 m grey box above the fascia line).
  'anjappar-65520': { name: 'Anjappar', frame: '#2a2c2e', wall: '#6a3a2c', fascia: false, text: '', span: [15.9, 20.6], bays: 'W W', awning: 'flat', awningHex: '#c8282a', heightM: 3.4, awningText: { text: 'ANJAPPAR', letters: '#f0c020' }, terrace: true },
  // r25-i 2026-11-29: business gone (now a dwelling); shop-templates.json (OSM 2026-11-14) still draws its eatery template with the old name.
  'any-thaim-delivery-23690': null,
  'argentalia-78811': { name: 'Argentalia', frame: '#e8e2cc', doorHex: '#1d1d1f', wall: '#e8e2cc', fascia: '#e8e2cc', fasciaH: 0.5, text: '', span: [0, 2.9], bays: 'P:0.3 C:2.0 P:0.3', heightM: 4.6 },
  'arles-60398': { name: 'Arles', frame: '#8a5a2a', doorHex: '#1d1d1f', wall: '#8a5a2a', plinth: '#2a2c2e', fascia: false, text: '', span: [0.3, 5.1], bays: 'W D:0.9', transom: true, awning: 'flat', awningHex: '#5a5c5e', signs: [{ text: 'ARLES', x: [1.7, 2.9], z: [2.2, 2.7], letters: '#f2f0ea' }], heightM: 4.6 },
  'attila-turkish-food-78174': null,
  'auberge-36577': { name: 'Auberge', frame: '#6a4020', doorHex: '#8a5a30', wall: '#6a4020', fascia: '#4a2e1a', fasciaH: 0.35, text: '', span: [0.9, 6.6], bays: 'B:0.3 D:0.9 B:0.3 W', transom: true, grid: [2, 1], plants: true, terrace: true, heightM: 4.2 },
  'baibua-75627': { name: 'Baibua', frame: '#1d1d1f', wall: '#1d1d1f', fascia: false, text: '', span: [14.6, 17.7], bays: 'W', awning: 'striped', awningHex: '#1d1d1f', awningHex2: '#ecebe6', signs: [{ text: 'VEGAN JUNK FOOD', x: [14.8, 17.5], z: [1.9, 2.3], letters: '#d8282a' }], heightM: 4.2 },
  // r25-i 2026-11-29, newest panorama: burgundy awning.
  'baires-40662': { name: 'Baires', frame: '#e6dfcf', wall: '#e6dfcf', plinth: '#1d1d1f', fascia: false, text: '', span: [0, 4.2], bays: 'd:1.1 B:0.3 W', grid: [3, 1], awning: 'dutch', awningHex: '#5a2a32', awningOver: [2, 2], plants: true },
  // r25-i 2026-11-29, newest panorama: dark front, white door, plain red flat awning, no rollers.
  'baires-60490': { name: 'Baires', frame: '#2a2c2e', wall: '#3a3c3e', fascia: false, text: '', span: [0, 5.2], bays: 'W:3.2 B:0.2 d:0.7 B', awning: 'flat', awningHex: '#b8282a', heightM: 4, doorHex: '#ecebe6' },
  'baked-59205': null,
  'bakers-roasters-33622': { name: 'Bakers & Roasters', frame: '#2f4f78', doorHex: '#2f4f78', wall: '#2f4f78', fascia: '#2a4570', fasciaH: 0.35, text: '', span: [1.2, 5.2], bays: 'W:1.3 C:1.5 W', grid: [2, 2], sign: 'round', signHex: '#c8a8b0', signAt: 'left', terrace: true, heightM: 3.7 },
  'balraj-67821': { name: 'Balraj', frame: '#ecebe6', wall: '#ecebe6', fascia: '#f1ece2', text: 'BALRAJ INDIAN RESTAURANT', letters: '#a8231c', span: [4.1, 7.7], bays: 'W D W D', grid: [1, 1], transom: true, sign: 'square', signHex: '#c8282a', signAt: 'left', textAt: [4.4, 7.7] },
  // r25-i 2026-11-29: business gone (now Amori); shop-templates.json (OSM 2026-11-14) still draws its eatery template with the old name.
  'banh-mi-ba-my-68914': null,
  'bar-bistro-river-68038': { name: 'River', frame: '#4a5048', doorHex: '#4a5048', wall: '#3a3e3a', fascia: '#2a2c2e', fasciaH: 0.25, text: '', span: [0, 9.4], bays: 'W W C:1.6 W W:3.0', grid: [2, 2], plants: true, heightM: 3.6 },
  'bar-dancing-multipla-74176': null,
  // r25-i 2026-11-29: business gone (now vacant); shop-templates.json (OSM 2026-11-14) keys this OSM-way wall to its AH template.
  'bar-karma-78156': null,
  // Sheet 02.
  'bar-ristorante-gallizia-64155': { name: 'Gallizia', frame: '#1d1d1f', wall: '#1d1d1f', fascia: '#1d1d1f', fasciaH: 0.8, text: 'GALLIZIA', letters: '#e8e6e0', text2: 'BAR RISTORANTE', span: [0, 5.3], bays: 'W D:0.9 W', terrace: true, heightM: 4.6 },
  'barada-54271': { name: 'Barada', frame: '#2a2c2e', doorHex: '#4a7aa8', wall: '#7a4a38', plinth: '#7a4a38', fascia: false, text: '', span: [0, 5.9], bays: 'W:1.4 B:0.6 C:1.6 B:0.6 W:1.5', grid: [2, 3], archSign: { text: '', hex: '#4b5a68' }, heightM: 5.0 },
  // r25-i 2026-11-29, newest panorama: black frame.
  'bella-storia-trattoria-italiana-64646': { name: 'Bella Storia', frame: '#1d1d1f', doorHex: '#1d1d1f', wall: '#6a3a30', fascia: false, text: '', span: [0.4, 4.4], bays: 'W:2.2 B:0.3 d:0.6 B:0.2 d:0.6', transom: true, sign: 'square', signHex: '#c8282a', signAt: 'right', heightM: 3.6 },
  'beyoglu-26283': { name: 'Beyoglu', frame: '#5a5c5e', wall: '#3a3c3e', fascia: '#8a8c8a', fasciaH: 0.25, text: '', span: [9.8, 18.0], bays: 'W W W B', grid: [2, 1], plants: true, terrace: true, heightM: 3.2 },
  'beyrouth-36814': { name: 'Beyrouth', frame: '#6a4a2a', doorHex: '#9a6a3a', wall: '#2a2c2e', fascia: false, text: '', span: [0, 7.8], bays: 'W:2.3 B:0.4 d:0.7 B:0.3 D:0.7 W', awning: 'striped', awningHex: '#c8282a', signs: [{ text: 'BEYROUTH', x: [0.3, 2.0], z: [1.7, 1.95], letters: '#c8282a' }, { text: 'BEYROUTH', x: [5.0, 7.2], z: [1.7, 1.95], letters: '#c8282a' }], heightM: 4.0 },
  'billy-s-thai-restaurant-73820': { name: "Billy's Thai", frame: '#ece6d6', doorHex: '#2a2c2e', wall: '#ece6d6', plinth: '#6a6c6e', fascia: '#ece6d6', fasciaH: 0.4, text: '', span: [0, 5.6], bays: 'd:0.8 B:0.3 W:1.0 W:1.1 B:0.3 d:0.8 B', transom: true, signs: [{ text: "BILLY'S THAI", x: [2.2, 3.0], z: [2.2, 2.6], letters: '#2a2c2e', board: '#ece6d6' }], heightM: 3.6 },
  'bir-tat-37903': { name: 'Bir Tat', frame: '#ecebe6', wall: '#ecebe6', plinth: '#d8282a', fascia: '#d8282a', fasciaH: 0.5, text: '', span: [0, 9.7], bays: 'B:0.8 W W W W W:1.8 B:0.4', transom: true, signs: [{ text: 'GRILLROOM', x: [0.4, 2.9], z: [4.25, 4.55], letters: '#f2f0ea' }, { text: 'BIR TAT', x: [3.2, 5.6], z: [4.12, 4.68], letters: '#f2f0ea', board: '#3a5aa8' }, { text: 'PIDE SALONU', x: [6.0, 9.3], z: [4.25, 4.55], letters: '#f2f0ea' }], heightM: 4.7 },
  // r25-i 2026-11-29, newest panorama: yellow front.
  'bisous-52622': { name: 'Bisous', frame: '#e3b320', doorHex: '#e8e2d4', wall: '#e3b320', plinth: '#2a2c30', fascia: '#2a2c30', fasciaH: 0.3, text: '', span: [0, 4.7], bays: 'd:0.8 B:0.3 W:1.9 B:0.2 d:1.0', grid: [3, 2], glass: '#5a4a38', plants: true, heightM: 4.2 },
  'bistro-amsterdam-74130': { name: 'Bistro Amsterdam', frame: '#e8e6e0', doorHex: '#1d1d1f', wall: '#2a2a2c', fascia: false, text: '', span: [0, 5.0], bays: 'd:1.0 B C B:0.6', archSign: { text: 'BISTRO AMSTERDAM', hex: '#1d1d1f', letters: '#e8e2d4' }, lanterns: true, plants: true, heightM: 4.0 },
  'bistro-de-la-mer-77684': { name: 'Bistro de la Mer', frame: '#1d1d1f', wall: '#2a2c2e', fascia: '#ece6d6', fasciaH: 0.3, text: '', span: [0, 5.0], bays: 'W:3.0 B:0.3 d:0.8 B', grid: [3, 2], glass: '#5a4a38', heightM: 4.1 },
  'bistrot-des-alpes-82275': { name: 'Bistrot des Alpes', frame: '#2a2a2c', wall: '#3a3a3c', pilaster: '#4a4a4c', fascia: '#3a3a3c', fasciaH: 0.3, text: '', span: [0, 9.4], bays: 'P:0.4 W:1.5 P:0.3 d:0.7 P:0.6 W:0.6 C:1.4 P:0.4 d:0.7 P:0.5 W:1.7 P:0.5', grid: [1, 2], heightM: 3.2 },
  // r25-i 2026-11-29, newest panorama: square windows with transoms, black doors, no board text.
  'bistrot-neuf-71114': { name: 'Bistrot Neuf', frame: '#e8e2d4', wall: '#e8e2d4', doorHex: '#1d1d1f', fascia: '#ece6d8', text: '', letters: '#b8282a', textH: 0.22, span: [5.8, 11.3], bays: 'W:1.6 B:0.2 D:0.8 B:0.6 W:1.5 B:0.1 d:0.7', terrace: true, heightM: 4, transom: true },
  // r25-i 2026-11-29, newest panorama: dark grey front.
  'blauw-56113': { name: 'Blauw', frame: '#2a2c2e', wall: '#3a3c3e', fascia: false, text: '', span: [0.4, 5.1], bays: 'd:0.6 B:0.2 W:2.7 B:0.2 d:0.5', transom: true, awning: 'flat', awningHex: '#4a4c4e', signs: [{ text: 'BLAUW', x: [2, 3.4], z: [1.6, 2.2], letters: '#c8282a' }], heightM: 4.2 },
  'blin-queen-78949': { name: 'Blin Queen', frame: '#e8e2d4', wall: '#e8e2d4', doorHex: '#2a2c2e', fascia: '#e8e2d4', fasciaH: 0.4, text: 'BLIN QUEEN', letters: '#2a2a2c', span: [0, 5.1], bays: 'B:0.3 W:2.2 B:0.1 W:0.8 d:1.0', grid: [3, 2], transom: true, glass: '#5a4a38', plants: true, heightM: 4.4 },
  'bloem-op-ijburg-06701': null,
  'blue-dragon-82246': { name: 'Blue Dragon', frame: '#ecebe6', wall: '#8a4a38', fascia: false, text: '', span: [9.2, 12.6], bays: 'W W', grid: [2, 1], glass: '#5a4a38', signs: [{ text: 'INDIAN RESTAURANT', x: [9.3, 12.6], z: [4.3, 5.0], letters: '#f2efe8', board: '#8a2a34' }], heightM: 3.2 },
  // Sheet 03.
  'blue-pepper-56684': { name: 'Blue Pepper', frame: '#e8e6e0', wall: '#8a3a2a', fascia: false, text: '', span: [0.6, 5.6], bays: 'B:0.6 d:0.9 B:0.5 W:0.8 B:0.5 W:0.9 B', windows: 'arched', plants: true, heightM: 3.6 },
  // r25-i 2026-11-29, newest panorama: light-blue front, navy/cream striped awning, terrace.
  'boeuf-53646': { name: 'Boeuf', frame: '#9ec0d0', wall: '#9ec0d0', fascia: '#2a2c2e', fasciaH: 0.3, text: '', span: [1.7, 10.6], bays: 'W W W W', grid: [2, 2], glass: '#5a4a38', plants: true, terrace: true, heightM: 3.8, awning: 'striped', awningHex: '#1f2a48', awningHex2: '#ece6d6' },
  'bojo-68561': { name: 'Bojo', frame: '#2e2420', wall: '#2e2420', fascia: '#3a2c26', text: 'INDONESIAN KITCHEN', letters: '#f2efe8', banner: { hex: '#e8c020', text: 'INDONESISCHE SPECIALITEITEN', letters: '#2e2420' }, shift: -1.0, span: [1.0, 5.3], bays: 'D W', sign: 'round', signHex: '#c8282a', signAt: 'left', heightM: 3.9 },
  'bougainville-65129': null,
  'bouillon-d-amsterdam-75580': { name: 'Bouillon', frame: '#9a4a22', wall: '#7a7470', pilaster: '#8a8480', plinth: '#6a6460', fascia: false, text: '', span: [0, 11.1], bays: 'W:2.9 P:0.8 W:2.6 P:1.1 W:2.5 P:1.2', windows: 'arched', grid: [3, 4], glass: '#4a3a30', heightM: 7.0 },
  // r25-i 2026-11-29, newest panorama: no canopy.
  'brandon-76429': { name: 'Brandon', frame: '#2a2c2e', wall: '#e8e2d4', buildingHex: '#e8e2d4', fascia: false, text: '', span: [0.6, 10], bays: 'B:0.8 W:1.6 B:1.4 d:0.9 B:1.3 W:2.4 B', signs: [{ text: 'CAFE BRANDON', x: [1.5, 2.9], z: [2.9, 3.2], letters: '#f2efe8' }, { text: 'BRANDON', x: [4.3, 5.4], z: [2.55, 2.8], letters: '#f2efe8', board: '#2a5aa8' }], heightM: 4.2 },
  // r25-i 2026-11-29, newest panorama: sand awning, first segment BREAKFAST.
  'brasserie-nenette-86764': { name: 'Nenette', frame: '#3a3a3a', wall: '#e8e2d4', fascia: false, text: '', span: [0.5, 12.9], bays: 'W:4.0 B:1.0 W:2.7 B:1.0 W:3.0 B', awning: 'flat', awningHex: '#c9bc9a', awningText: { text: '', letters: '#4a3e2a' }, awningSegments: [{ x: [1.1, 4.9], text: 'BREAKFAST' }, { x: [5.9, 8.6], text: 'LUNCH' }, { x: [9.6, 12.6], text: 'COFFEE' }], terrace: true, heightM: 3.5 },
  'bret-43513': { name: 'Bret', frame: '#c8282a', wall: '#b82a24', fascia: false, text: '', span: [2.2, 9.5], bays: 'W W W W W', grid: [1, 3], facade: { outline: [[0, 7.0], [12.1, 7.0]], hex: '#b82a24', ribs: '#9a2020' }, terrace: true, plants: true, heightM: 6.8 },
  'bridges-50983': { name: 'Bridges', frame: '#5a3a28', wall: '#7a4a38', plinth: '#8a8480', fascia: '#8a8480', fasciaH: 0.3, text: '', span: [1.8, 11.0], bays: 'W:3.3 B:0.4 P:1.5 B:0.3 W', grid: [5, 2], glass: '#5a4a38', plants: true, heightM: 3.4 },
  // r25-i 2026-11-29, newest panorama: upper storeys are not dark; no buildingHex.
  'bromo-indah-70189': { name: 'Bromo Indah', frame: '#ece6d6', doorHex: '#2a2c2e', wall: '#ece6d6', fascia: false, text: '', span: [0.2, 4.8], bays: 'W:0.8 d:0.8 B:0.5 W:1.6 B', signs: [{ text: 'INDONESISCH', x: [2.4, 3.6], z: [2.6, 2.9], letters: '#2a2c2e', board: '#ece6d6' }], heightM: 3.6 },
  'brouwerij-t-ij-69757': { name: "Brouwerij 't IJ", frame: '#1f3a30', doorHex: '#2f5a48', wall: '#7a5a48', plinth: '#7a5a48', fascia: false, text: '', span: [0, 12.4], bays: 'W:1.2 B:1.6 W:0.8 B:0.5 W:0.8 B:0.4 D:0.9 B:0.6 D:0.9 B:0.7 W:0.8 B:0.4 W:0.7 B:0.3 W:0.7', grid: [1, 2], awning: 'flat', awningHex: '#2a2c2e', signs: [{ text: 'VROUWEN', x: [5.6, 6.6], z: [2.75, 3.0], letters: '#f2f0ea', board: '#1f3a30' }, { text: 'MANNEN', x: [7.0, 8.0], z: [2.75, 3.0], letters: '#f2f0ea', board: '#1f3a30' }], lanterns: true, terrace: true, heightM: 4.3 },
  'brouwerij-troost-26831': { name: 'Brouwerij Troost', frame: '#3a3a3a', wall: '#6a3a2c', plinth: '#4a3e3a', fascia: '#b8282a', fasciaH: 0.3, text: '', span: [5.8, 27.3], bays: 'B:0.9 W:1.0 B:0.6 W:0.9 B:1.5 W:2.1 D:2.5 B:0.6 W:2.8 B:0.9 W:0.9 B:0.9 W:1.1 B:0.5 W:0.8 B', grid: [3, 1], signs: [{ text: 'TROOST', x: [14.0, 17.4], z: [4.1, 4.75], letters: '#1d1d1f', tiles: '#ecebe6' }, { text: 'BROUWERIJ', x: [14.6, 16.8], z: [4.85, 5.1], letters: '#ecebe6' }], terrace: true, heightM: 3.4 },
  'brunchdale-51598': { name: 'Brunchdale', frame: '#2a2c2e', wall: '#ddd5c4', pilaster: '#ddd5c4', buildingHex: '#ddd5c4', fascia: false, text: '', span: [0, 22.5], bays: 'P:0.5 W:4.6 P:0.6 W:1.3 C:1.4 W:2.1 P:0.6 W:4.8 P:0.6 O:4.9 P:0.6 B', grid: [4, 2], heightM: 7.0 },
  // r25-i 2026-11-29, newest panorama: off-white front, dark board BREAKFAST · BRUNCH · LUNCH, black flat awning.
  'brunchie-71533': { name: 'Brunchie', frame: '#ece8de', doorHex: '#e8e6e0', wall: '#ece8de', fascia: '#3a3c40', fasciaH: 0.3, text: 'BREAKFAST · BRUNCH · LUNCH', span: [0.6, 4.6], bays: 'W:2.7 B:0.2 d:0.8', signs: [{ text: 'BRUNCHIE', x: [1.4, 2.6], z: [2.1, 2.4], letters: '#d8d4cc' }], transom: true, heightM: 3.9, letters: '#f2f0ea', awning: 'flat', awningHex: '#1d1d1f' },
  'brut-de-mer-57580': { name: 'Brut de Mer', frame: '#ece8de', doorHex: '#ece8de', wall: '#e8e2d4', buildingHex: '#e8e2d4', fascia: '#2b3a55', fasciaH: 0.35, text: 'BRUT DE MER', letters: '#e8e2d4', span: [0.7, 5.4], bays: 'W:0.5 D:0.9 B:0.2 C:2.0 B', transom: true, plants: true, heightM: 4.0 },
  'buffet-van-odette-76062': { name: 'Buffet van Odette', frame: '#2a2c2e', wall: '#7a4a38', plinth: '#6a6c6e', fascia: false, text: '', span: [0.5, 11.2], bays: 'W:1.1 B:0.6 W:1.0 B:3.0 W:4.0 B', awning: 'canopy', awningHex: '#ecebe6', awningOver: [4, 4], terrace: true, plants: true, heightM: 4.2 },
  // Sheet 04.
  'buiten-amsterdam-48608': { name: 'Buiten', frame: '#2f6464', fascia: false, text: '', span: [0, 14.7], bays: 'none', facade: { outline: [[0, 5.1], [2.3, 5.1], [2.3, 5.3], [8.4, 6.9], [14.2, 5.3], [14.7, 5.3]], hex: '#3f7f80', ribs: '#356c6d', windows: [{ xs: [5.65, 7.4, 9.2, 10.9], rows: [[1.2, 1.9], [2.0, 2.7], [3.1, 3.75], [3.8, 4.45], [4.5, 5.1]], w: 1.5, frameHex: '#2f6464' }] }, plants: true },
  'bullewijck-par-hasard-01986': { name: 'Bullewijck', frame: '#2a2c2e', wall: '#8a8580', plinth: '#8a8580', fascia: false, text: '', span: [0, 19.8], bays: 'W:4.0 C:2.6 W W W', grid: [3, 1], awning: 'box', awningHex: '#b8282a', awningText: { text: '', letters: '#f2f0ea' }, awningSegments: [{ x: [0, 1.4] }, { x: [6.7, 11.6], text: 'KOFFIE LUNCH BORREL' }, { x: [11.7, 16.6], text: 'BULLEWIJCK' }, { x: [16.7, 19.8], text: 'EEN BEETJE' }], signs: [{ text: 'BULLEWIJCK', x: [2.4, 7.9], z: [4.15, 4.85], letters: '#7a4a32' }], facade: { outline: [[0, 7.4], [19.8, 7.4]], hex: '#8a8580', windows: [{ xs: [1.7, 5.3, 8.9, 12.6, 16.2], rows: [[5.4, 6.6]], w: 3.0, frameHex: '#5a5c5e' }] }, terrace: true, plants: true, heightM: 4.2 },
  'buurman-buurman-eetwinkel-de-with-02216': { name: 'Buurman & Buurman', frame: '#eeece6', wall: '#3a3f45', plinth: '#3a3f45', fascia: '#e6e3dc', fasciaH: 0.22, text: '', span: [0, 9.0], bays: 'W:1.4 B:0.8 D:0.9 B:0.65 W:2.25 B:0.6 W:2.3', grid: [1, 1], transom: true, heightM: 4.0 },
  'cabron-59249': { name: 'Cabron', frame: '#5fa58a', doorHex: '#2a2c2e', wall: '#5fa58a', fascia: '#6ab095', fasciaH: 0.6, text: '', span: [0.5, 5.7], bays: 'd:0.8 W:1.2 D:0.6 W:0.9 W:0.9', grid: [2, 2], glass: '#5a4a38', heightM: 4.2 },
  'cafe-carbon-72095': { name: 'Carbon', frame: '#3a2a22', wall: '#3a2a22', fascia: '#2a1f1a', fasciaH: 0.5, text: '', span: [2.3, 12.7], bays: 'W W W D:1.0 W W', grid: [2, 1], awning: 'box', awningHex: '#1d1d1f', awningText: { text: '', letters: '#f2efe8' }, awningSegments: [{ x: [2.3, 5.3], text: 'CAFE CARBON' }, { x: [5.4, 9.0], text: 'CAFE CARBON' }, { x: [9.2, 12.6], text: 'CAFE CARBON' }], signs: [{ text: 'GULPENER', x: [4.5, 6.6], z: [3.95, 4.35], letters: '#2f9a4a' }], terrace: true, heightM: 4.4 },
  'cafe-caron-05340': { name: 'Caron', frame: '#9ab0ac', wall: '#9ab0ac', fascia: '#9ab0ac', fasciaH: 0.2, text: '', span: [0, 10.4], bays: 'W W W W W W', grid: [2, 2], glass: '#5a4a38', plants: true, heightM: 3.2 },
  'cafe-de-klos-72453': { name: 'De Klos', frame: '#1d1d1f', wall: '#2a2a2c', buildingHex: '#3a3a3c', fascia: false, text: '', span: [0.3, 6.3], bays: 'W:1.3 B:0.4 d:0.7 B:0.4 W:1.6 B:0.2 W:1.3', grid: [2, 2], glass: '#4a3a30', sign: 'square', signHex: '#e3c020', signAt: 'left', heightM: 4.0 },
  'cafe-diner-t-weesperplein-54930': { name: "'t Weesperplein", frame: '#1d1d1f', doorHex: '#1d1d1f', wall: '#1d1d1f', buildingHex: '#d8d4cc', fascia: '#1d1d1f', text: "'T WEESPERPLEIN", textAt: [1.9, 4.6], letters: '#e8e6e0', span: [0.2, 6.1], bays: 'W:1.5 C:1.5 W:1.1 B:0.5 d:0.9 B', grid: [2, 3], glass: '#5a4a38', plants: true, heightM: 4.6 },
  'cafe-kadijk-70737': { name: 'Kadijk', frame: '#5a2a1a', doorHex: '#6a3420', wall: '#5a2a1a', fascia: false, text: '', span: [0, 5.4], bays: 'B:0.5 W:1.5 B:0.4 D:0.8 B:0.6 W', transom: true, glass: '#4a3a30', awning: 'flat', awningHex: '#b8282a', plants: true, terrace: true, heightM: 5.4 },
  'cafe-luxembourg-71813': { name: 'Luxembourg', frame: '#3a3634', wall: '#3a3634', fascia: '#5a5c58', fasciaH: 0.3, text: '', span: [0, 11.4], bays: 'W W W W W W W', grid: [2, 1], awning: 'canopy', awningHex: '#6a6c68', terrace: true, heightM: 3.4 },
  // r25-i 2026-11-29, newest panorama: board reads MAURITS.
  'cafe-maurits-18332': { name: 'Maurits', frame: '#1d1d1f', wall: '#1d1d1f', fascia: '#1d1d1f', fasciaH: 0.7, text: 'MAURITS', letters: '#d8d4cc', span: [9.9, 14], bays: 'W W', grid: [2, 1], awning: 'flat', awningHex: '#2a2c2e', terrace: true, heightM: 4.4 },
  // r25-i 2026-11-29, newest panorama: teal flat awning.
  'cafe-modern-00305': { name: 'Modern', frame: '#e8e2d4', wall: '#c8bfa8', pilaster: '#c8bfa8', plinth: '#7a4a38', fascia: '#c8bfa8', fasciaH: 0.25, text: '', span: [4.9, 16.6], bays: 'P:0.3 W P:0.5 W P:0.5 W P:0.5 W P:0.5 W P:0.5 W P:0.5 W P:0.3', grid: [1, 2], glass: '#5a4a38', plants: true, heightM: 4.5, awning: 'flat', awningHex: '#1fa39a' },
  'cafe-parlotte-69678': { name: 'Parlotte', frame: '#d8ccb0', doorHex: '#d8ccb0', wall: '#5a3a30', fascia: false, text: '', span: [0, 5.6], bays: 'B:0.4 C:1.8 C:1.8 B', awning: 'flat', awningHex: '#3a3836', glass: '#4a3a30', terrace: true, heightM: 4.6 },
  // r25-i 2026-11-29, newest panorama: white front, two dark doors, PIAZZA in dark letters, no awning, 3.4 m.
  'cafe-piazza-82586': { name: 'Piazza', frame: '#ecebe6', wall: '#ecebe6', fascia: false, text: '', shift: -2, span: [2, 6.7], bays: 'W:1.6 B:0.2 d:1.0 B:0.3 d:0.9', grid: [1, 2], signs: [{ text: 'PIAZZA', x: [2.5, 3.5], z: [2, 2.3], letters: '#2a2c2e' }], heightM: 3.4, doorHex: '#2a2c2e' },
  'cafe-warung-pas-22965': null,
  'cai-cai-15768': { name: 'Cai Cai', frame: '#5a1f22', wall: '#3a1a1a', fascia: false, text: '', span: [1.0, 18.0], bays: 'd:0.6 W:1.3 D:0.6 W:1.0 B:0.3 W:4.0 B:0.5 W:4.1 B:0.3 W:3.1 B:0.3 d:0.6', grid: [4, 1], glass: '#5a4a38', signs: [{ text: 'MITO', x: [1.7, 4.2], z: [3.25, 3.75], letters: '#2a2c2e', board: '#ece8e0' }], awning: 'flat', awningHex: '#2f5a40', awningSegments: [{ x: [5.0, 9.0] }, { x: [9.5, 13.6] }, { x: [13.9, 17.0] }], heightM: 3.9 },
  // Sheet 05.
  'calisto-76282': { name: 'Calisto', frame: '#2a2c2e', wall: '#ecebe6', buildingHex: '#ecebe6', fascia: false, text: '', span: [0.8, 11.6], bays: 'B:0.5 W:1.1 B:3.5 d:0.7 B:1.3 W:1.1 B:0.8 W:1.1 B', grid: [2, 3], plants: true, heightM: 3.6 },
  'calle-ocho-59713': { name: 'Calle Ocho', frame: '#3a3a36', wall: '#3a3a36', fascia: false, text: '', span: [0, 6.3], bays: 'W W W', awning: 'canopy', awningHex: '#e8e4dc', terrace: true, heightM: 3.6 },
  'camino-taqueria-36027': { name: 'Camino', frame: '#2a2420', wall: '#2a2420', fascia: '#2a2c2e', fasciaH: 0.3, text: '', span: [0, 8.8], bays: 'B:0.7 d:0.7 B:0.3 W:1.5 C:1.3 W:1.2 W:1.4 B', transom: true, signs: [{ text: 'BISCUIT BABE', x: [2.0, 3.3], z: [1.6, 2.0], letters: '#ece8e0' }, { text: 'BISCUIT BABE', x: [5.5, 6.7], z: [1.6, 2.0], letters: '#ece8e0' }], heightM: 4.2 },
  'cannibale-royale-52862': { name: 'Cannibale Royale', frame: '#4a525e', wall: '#5a6270', fascia: false, text: '', span: [0, 13.6], bays: 'W:5.2 B:0.6 C:2.2 B:0.4 W:3.3 B:0.6 d:0.7', grid: [2, 2], awning: 'box', awningHex: '#1d1d1f', awningSegments: [{ x: [1.3, 4.3] }, { x: [5.0, 7.3] }, { x: [7.5, 10.9] }], heightM: 4.6 },
  'cannibale-royale-handboogstraat-75878': null,
  // r25-i 2026-11-29, newest panorama: dark green-black front, 4 m.
  'cantina-caliente-70417': { name: 'Cantina Caliente', frame: '#1f2a26', wall: '#1f2a26', plinth: '#8a5a48', buildingHex: '#d8b888', fascia: false, text: '', span: [0.6, 7.2], bays: 'W W W W', grid: [3, 3], awning: 'box', awningHex: '#3a8a96', awningText: { text: '', letters: '#f2efe8' }, awningSegments: [{ x: [0.8, 3.9], text: 'CANTINA CALIENTE' }, { x: [3.9, 7.1], text: 'CANTINA CALIENTE' }], heightM: 4 },
  'cantine-de-caron-52471': null,
  'carletto-67455': { name: 'Carletto', frame: '#1d1d1f', doorHex: '#1d1d1f', wall: '#1d1d1f', fascia: '#1d1d1f', fasciaH: 0.6, text: '', span: [0, 6.0], bays: 'B:0.4 W:1.0 C:1.1 W:0.7 B:0.6 W:1.1 B', grid: [2, 2], plants: true, heightM: 4.3 },
  'cartagena-62560': { name: 'Cartagena', frame: '#ecebe6', wall: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.4, text: '', span: [0, 3.6], bays: 'W', grid: [3, 3], transom: true, signs: [{ text: 'CARTAGENA', x: [1.2, 2.3], z: [2.2, 2.55], letters: '#f2efe8', board: '#d8501f' }], heightM: 4.3 },
  'casa-nostra-52357': { name: 'Casa Nostra', frame: '#ecebe6', pilaster: '#ecebe6', doorHex: '#1d1d1f', wall: '#2a2a2c', fascia: false, text: '', span: [1.6, 6.7], bays: 'P:0.8 B:0.4 C:2.1 B:0.3 P:1.5', heightM: 4.6 },
  'casa-peru-68820': null,
  'cascada-40347': null,
  'castillo-79394': { name: 'Castillo', frame: '#2a2420', wall: '#5a2a20', fascia: false, text: '', span: [1.2, 3.8], bays: 'B:0.5 C:1.2 B', awning: 'dutch', awningHex: '#1f5a40', plants: true, heightM: 3.4 },
  'cavataria-14248': { name: 'Cavataria', frame: '#4a2a1a', wall: '#4a2a1a', pilaster: '#6a3a2a', fascia: false, text: '', span: [0.4, 8.1], bays: 'W W:1.5 P:0.7 W W', transom: true, awning: 'box', awningHex: '#1f4d3a', awningText: { text: '', letters: '#f2efe8' }, awningSegments: [{ x: [0.4, 3.9], text: 'CAVATARIA' }, { x: [4.6, 8.1], text: 'CAVATARIA' }], signs: [{ text: 'CAVATARIA', x: [1.3, 3.0], z: [1.3, 1.6], letters: '#c8d0d0' }, { text: 'CAVATARIA', x: [5.4, 7.4], z: [1.3, 1.6], letters: '#c8d0d0' }], terrace: true, heightM: 4.4 },
  'cedars-05128': { name: 'Cedars', frame: '#c8ccd0', wall: '#c8ccd0', fascia: false, text: '', span: [0, 9.7], bays: 'W W W W W W', grid: [1, 3], glass: '#5a6a74', heightM: 6.4 },
  'chadni-chowk-17679': { name: 'Chadni Chowk', frame: '#e8e2cc', wall: '#7a4a38', fascia: false, text: '', span: [0.5, 7.4], bays: 'B:1.9 d:1.4 B:1.0 W:2.1 B', grid: [3, 1], transom: true, heightM: 3.2 },
  // Sheet 06.
  'cham-so-good-58473': { name: 'Cham So Good', frame: '#2a2c2e', wall: '#e8e6e0', fascia: false, text: '', span: [0, 4.7], bays: 'W', awning: 'box', awningHex: '#1f2f50', signs: [{ text: 'BESTELLEN & AFHALEN', x: [0.3, 2.4], z: [1.0, 1.6], letters: '#2a2c2e', board: '#e8e6e0' }], heightM: 4.6 },
  'chateau-amsterdam-13565': { name: 'Chateau', frame: '#2a2c2e', wall: '#3c3e40', buildingHex: '#3c3e40', fascia: false, text: '', span: [0, 20.4], bays: 'B:4.3 W:1.0 B:0.3 W:0.9 B:1.6 C:3.3 B', awning: 'canopy', awningHex: '#2a2c2e', awningOver: [5, 5], heightM: 5.0 },
  // r25-i 2026-11-29, newest panorama: black flat awning lettered CHHIWAT BLADI, dark door; no arch sign.
  'chhiwat-bladi-lunch-grill-62478': { name: 'Chhiwat Bladi', frame: '#2a2c2e', doorHex: '#2a2c2e', wall: '#2a2c2e', fascia: false, text: '', span: [0.6, 11.5], bays: 'W W W W:1.7 C:2.3 B:0.2 D:1.2', heightM: 3.9, awning: 'flat', awningHex: '#1d1d1f', awningText: { text: 'CHHIWAT BLADI', letters: '#f2f0ea' } },
  'china-supreme-99001': null,
  'chuzo-king-77947': null,
  // r25-i 2026-11-29, newest panorama: no floating RESTAURANT letters; upper storeys are not repainted.
  'cinq-oriental-bistro-47188': { name: 'Cinq', frame: '#3a3a3a', wall: '#3a3a3a', fascia: false, text: '', span: [1.9, 22], bays: 'B:2.1 W:3.0 B:0.8 W:5.8 B:0.8 W:4.2 B', grid: [3, 2], heightM: 3.9 },
  'city-noord-eethuis-84998': { name: 'City Noord', frame: '#ecebe6', wall: '#ecebe6', plinth: '#7a3a30', fascia: false, text: '', span: [0, 4.4], bays: 'W', grid: [3, 1], signs: [{ text: 'CITY NOORD', x: [0.5, 3.0], z: [2.75, 3.15], letters: '#c8282a', board: '#f2efe8' }], heightM: 3.3 },
  'classico-37221': { name: 'Classico', frame: '#e3e0d8', doorHex: '#e3e0d8', wall: '#e3e0d8', fascia: '#8a8a86', fasciaH: 0.35, text: 'RISTORANTE CLASSICO CUCINA ITALIANA', letters: '#f2efe8', span: [0, 6.7], bays: 'B:0.6 C:1.6 B:0.3 W:3.3 B', signs: [{ text: 'CLASSICO', x: [3.3, 5.1], z: [2.0, 2.4], letters: '#f2efe8' }], heightM: 3.8 },
  'colima-71772': { name: 'Colima', frame: '#2a2420', wall: '#c8a040', pilaster: '#c8a040', fascia: false, text: '', span: [0, 9.9], bays: 'P:1.0 W:2.0 B:0.4 C:2.5 B:0.4 W:2.6 P:1.0', grid: [2, 2], signs: [{ text: 'RESTAURANTE-BAR', x: [3.4, 7.8], z: [4.7, 5.1], letters: '#3a2a1a', board: '#e8dcc0' }, { text: 'PATA NEGRA', x: [3.8, 7.4], z: [4.15, 4.65], letters: '#3a2a1a', board: '#e8dcc0' }], heightM: 6.0 },
  // r25-i 2026-11-29, newest panorama: black front, plain red awning, 4.2 m, terrace.
  'couscous-bar-61747': { name: 'Couscous Bar', frame: '#1d1d1f', wall: '#1d1d1f', fascia: false, text: '', span: [0, 4.6], bays: 'W W', awning: 'flat', awningHex: '#b8282a', plants: true, terrace: true, heightM: 4.2 },
  'couscous-club-53618': { name: 'Couscous Club', frame: '#5a3a28', wall: '#5a3a28', plinth: '#c8a060', fascia: '#7a5a3a', fasciaH: 0.6, text: 'COUSCOUS CLUB', letters: '#d8b860', span: [0.5, 4.3], bays: 'D:0.8 B:0.3 W', awning: 'striped', awningHex: '#e8e4dc', awningHex2: '#8a6a4a', heightM: 4.3 },
  'ctaste-77277': { name: 'Ctaste', frame: '#232a4a', wall: '#232a4a', buildingHex: '#e8e6e0', fascia: '#232a4a', fasciaH: 0.3, text: '', span: [0, 6.4], bays: 'W W W W', grid: [3, 3], windows: 'arched', signs: [{ text: 'CTASTE', x: [1.0, 2.6], z: [0.12, 0.42], letters: '#e84a8a' }], heightM: 3.4 },
  'cucina-casalinga-34703': { name: 'Kledingreparatie', frame: '#e8e6e0', wall: '#e8e6e0', fascia: '#e3c020', fasciaH: 0.6, text: 'KLEDINGREPARATIE', letters: '#2a2c2e', span: [0.2, 5.6], bays: 'W W W', grid: [2, 1], heightM: 4.3 },
  'de-aardige-pers-58278': { name: 'De Aardige Pers', frame: '#6a3a22', doorHex: '#6a3a22', wall: '#6a3a22', fascia: '#5a2e1c', fasciaH: 0.9, text: '', span: [0.8, 10.6], bays: 'W:2.8 W:0.8 B:0.5 C:1.1 B:0.6 W W', grid: [2, 1], signs: [{ text: 'ODIN', x: [1.1, 1.9], z: [2.3, 2.6], letters: '#f2efe8', board: '#c8282a' }], heightM: 4.4 },
  'de-italiaan-66559': { name: 'De Italiaan', frame: '#2a2420', wall: '#3a3c40', buildingHex: '#3a3c40', fascia: false, text: '', span: [0.4, 10.0], bays: 'W W D:0.9 W B:0.4 W W', grid: [2, 2], awning: 'box', awningHex: '#b8282a', awningText: { text: '', letters: '#f2efe8' }, awningSegments: [{ x: [0.5, 6.8], text: 'DE ITALIAAN' }, { x: [6.8, 9.8], text: 'DE ITALIAAN' }], terrace: true, plants: true, heightM: 3.6 },
  'de-juwelier-77678': { name: 'De Juwelier', frame: '#5a3420', wall: '#5a3420', plinth: '#2a3550', fascia: '#4a2a18', fasciaH: 0.9, text: '', span: [0, 5.4], bays: 'P:0.5 B:0.5 D:0.9 W:2.6 P:0.7', heightM: 5.6, plants: true },
  // Sheet 07.
  'de-nieuwe-khl-80851': null,
  'de-nieuwe-rai-93538': { name: 'De Nieuwe Rai', frame: '#3a2a22', wall: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.5, text: '', span: [0, 15.5], bays: 'W W W D:0.9 W W W W', grid: [2, 1], awning: 'flat', awningHex: '#c8282a', signs: [{ text: 'LUNCHROOM', x: [6.1, 8.1], z: [3.75, 4.05], letters: '#3a2a22', board: '#ecebe6' }], terrace: true, heightM: 4.0 },
  'de-palmboom-71180': { name: 'De Palmboom', frame: '#ecebe6', doorHex: '#1d1d1f', wall: '#e8e2cc', buildingHex: '#3a3c40', fascia: '#e8e2cc', fasciaH: 0.3, text: '', span: [0, 5.9], bays: 'W:2.4 B:0.3 d:0.8 B:0.3 W', grid: [3, 4], heightM: 4.2 },
  'de-patchka-56486': { name: 'De Patchka', frame: '#2a2c2e', wall: '#e8e6e0', fascia: '#e8e6e0', fasciaH: 0.8, text: 'DE PATCHKA', textAt: [0.8, 3.9], letters: '#1d1d1f', span: [0, 4.6], bays: 'W', awning: 'flat', awningHex: '#e8e6e0', heightM: 4.6 },
  'de-pizzakamer-30670': { name: 'De Pizzakamer', frame: '#3a3a2a', doorHex: '#3a3a2a', wall: '#3a4a6a', fascia: '#2a2c2e', fasciaH: 0.3, text: 'DE PIZZAKAMER', textH: 0.15, letters: '#e8e6e0', span: [1.4, 12.4], bays: 'W:1.9 B:0.6 C:1.5 B:0.7 W:1.9 B:0.6 W:2.4 B', grid: [2, 2], terrace: true, heightM: 3.6 },
  'desa-61346': { name: 'Desa', frame: '#ece6d6', wall: '#ece6d6', fascia: '#ece6d6', fasciaH: 1.0, text: 'DESA', textAt: [1.5, 4.3], letters: '#8a6a4a', text2: 'AUTENTIEK INDONESISCH RESTAURANT', awning: 'flat', awningHex: '#ece6d6', span: [0, 5.8], bays: 'W D:1.2 W', terrace: true, plants: true, heightM: 4.6 },
  'di-luca-43829': { name: 'Di Luca', frame: '#7a4a28', doorHex: '#7a4a28', wall: '#4a2e1c', fascia: '#3a2414', fasciaH: 0.3, text: 'DI LUCA', textH: 0.18, letters: '#d8c8a8', span: [0, 32.1], bays: 'B:1.5 W W W W C:1.8 W W W W W W W W W', grid: [3, 1], glass: '#5a4a38', plants: true, terrace: true, heightM: 3.9, facade: { outline: [[0, 6.8], [32.1, 6.8]], hex: '#5a3a24', ribs: '#4a2e1c' } },
  // r25-i 2026-11-29, newest panorama: white front, no canopy.
  'dignita-93370': { name: 'Dignita', frame: '#ece8de', doorHex: '#7a3a24', wall: '#ece8de', plinth: '#6a6c6e', fascia: false, text: '', span: [0.9, 7.7], bays: 'C:1.4 B:0.5 W:3.1 B:0.5 d:0.6 B', transom: true, awningOver: [2, 2], plants: true, heightM: 4.3 },
  'dionysos-taverna-36240': { name: 'Dionysos Taverna', frame: '#ecebe6', wall: '#ecebe6', fascia: '#ecebe6', fasciaH: 1.0, text: '', span: [0, 5.0], bays: 'd:0.8 W:1.4 B:0.2 W:1.4 B', awning: 'box', awningHex: '#b8282a', awningText: { text: 'DIONYSOS TAVERNA', letters: '#f2efe8' }, plants: true, heightM: 4.7 },
  'domenica-67762': { name: 'Domenica', frame: '#2a2c30', wall: '#2a2c30', fascia: false, text: '', span: [1.4, 6.8], bays: 'W D:0.8 W', plants: true, heightM: 3.4 },
  // r25-i 2026-11-29, newest panorama: orange front.
  'dong-son-takeaway-restaurant-72773': { name: 'Dong Son', frame: '#d8782a', wall: '#d8782a', fascia: '#d8782a', fasciaH: 0.3, text: '', span: [1.9, 5.5], bays: 'W W W', grid: [1, 2], heightM: 3.2 },
  // r25-i 2026-11-29, newest panorama: yellow and white striped awning.
  'dos-73278': { name: 'Dos', frame: '#ecebe6', wall: '#7a4a38', fascia: false, text: '', span: [0.6, 15.3], bays: 'W:4.0 B:0.6 W:1.5 B:0.6 W:1.8 B:0.4 W:3.4 B', transom: true, grid: [3, 2], awning: 'striped', awningHex: '#e8c040', terrace: true, heightM: 4.6, awningHex2: '#f2f0ea' },
  'eatmosfera-82121': { name: 'Eatmosfera', frame: '#2a2c2e', wall: '#ecebe6', buildingHex: '#8a5a44', fascia: false, text: '', span: [0.6, 4.9], bays: 'W', grid: [3, 2], heightM: 3.3 },
  'eetcafe-koevoet-72933': { name: 'Koevoet', frame: '#1d1d1f', doorHex: '#1d1d1f', wall: '#ece6d6', plinth: '#ece6d6', fascia: false, text: '', span: [0.9, 5.1], bays: 'W:1.4 B:0.1 D:0.8 B:0.1 W:1.0 d:0.8', grid: [2, 3], sign: 'lamp', signAt: 'left', plants: true, heightM: 4.0 },
  'eetcafe-t-pakhuis-75883': { name: "'t Pakhuis", frame: '#2a2a28', wall: '#2a2a28', fascia: false, text: '', span: [0.8, 9.4], bays: 'd:1.1 W W W', grid: [2, 1], awning: 'striped', awningHex: '#1f1f1f', awningHex2: '#e8e4dc', sign: 'lamp', signAt: 'left', heightM: 4.4 },
  'eetcafe-van-beeren-82699': { name: 'Van Beeren', frame: '#1f2a24', wall: '#7a5a48', plinth: '#8a8480', pilaster: '#8a8480', fascia: false, text: '', span: [0.4, 7.4], bays: 'W:2.3 B:0.3 P:0.9 B:0.3 W:2.9 B', grid: [3, 2], signs: [{ text: 'EETCAFE VAN BEEREN', x: [4.6, 7.0], z: [3.6, 3.85], letters: '#e8e2d4', board: '#1f2a24' }], awning: 'flat', awningHex: '#2a2c2e', awningOver: [0, 0], heightM: 4.3 },
  // Sheet 08.
  // r25-i 2026-11-29, newest panorama: red flat awning lettered EGGS BENADDICTED (was a white canopy).
  'eggs-benaddicted-72390': { name: 'Eggs Benaddicted', frame: '#2a2c2e', wall: '#e8e2d4', fascia: false, text: '', span: [4.4, 8.8], bays: 'W', grid: [2, 1], awning: 'flat', awningHex: '#c02a2a', terrace: true, heightM: 3.6, awningText: { text: 'EGGS BENADDICTED', letters: '#f2f0ea' } },
  'el-torado-grill-68110': { name: 'El Torado', frame: '#1d1d1f', doorHex: '#1d1d1f', wall: '#1d1d1f', fascia: '#1d1d1f', fasciaH: 0.6, text: 'ARGENTINA EL TORADO GRILL', letters: '#d8d4cc', span: [0, 5.5], bays: 'W D:0.9 W D:0.9 W', grid: [1, 2], banner: { hex: '#b8282a', text: 'GRILL STEAKHOUSE', letters: '#f2efe8' }, heightM: 4.6 },
  'ethiopisch-restaurant-addis-ababa-66610': null,
  'fabian-78620': { name: 'Fabian', frame: '#ecebe6', wall: '#3a3c40', fascia: '#3a3c40', fasciaH: 0.6, text: 'STEAKHOUSE', letters: '#ece6d6', sign: 'round', signHex: '#c8282a', span: [0.9, 5.0], bays: 'B:0.4 W:2.4 B:0.2 d:0.6 B', heightM: 4.0 },
  'feduzzi-85026': { name: 'Feduzzi', frame: '#4a2a1c', wall: '#5a3a2c', fascia: false, text: '', span: [0, 9.2], bays: 'W:4.4 B:0.4 D:0.9 W', grid: [3, 1], glass: '#5a4a38', awning: 'flat', awningHex: '#9a1f22', awningText: { text: '', letters: '#f2efe8' }, awningSegments: [{ x: [0.2, 4.6], text: 'ITALIAANSE DELICATESSEN' }, { x: [4.8, 9.2], text: 'TRAITEUR' }], signs: [{ text: 'FEDUZZI', x: [2.5, 4.9], z: [4.7, 5.2], letters: '#d8d4cc' }], heightM: 4.2 },
  'fiaschetteria-pistoia-59698': { name: 'Fiaschetteria Pistoia', frame: '#ecebe6', doorHex: '#ecebe6', wall: '#ecebe6', fascia: false, text: '', span: [0, 4.4], bays: 'B:0.6 d:1.1 B:0.2 W', transom: true, grid: [3, 3], sign: 'lamp', signAt: 'left', heightM: 4.0 },
  // r25-i 2026-11-29: business gone (now a Saint-Jean deli / soft serve); shop-templates.json (OSM 2026-11-14) still draws its eatery template with the old name.
  'fiaschetteria-pistoia-73112': null,
  'fiko-80855': null,
  'flore-68170': { name: 'Flore', frame: '#f2f0ea', wall: '#ece8de', fascia: false, text: '', span: [4.6, 16.4], bays: 'W W W W W', grid: [2, 1], awning: 'scalloped', awningHex: '#f2f0ea', terrace: true, plants: true, heightM: 4.0 },
  'florentin-st-81813': null,
  // r25-i 2026-11-29, newest panorama: dark frame, cream wall, dark FLOW awning, terrace.
  'flow-62418': { name: 'Flow', frame: '#2a2c2e', doorHex: '#b8282a', wall: '#ece6d6', fascia: false, text: '', span: [0.9, 4.6], bays: 'W:2.4 B:0.2 d:0.8', grid: [3, 2], plants: true, heightM: 4.3, awning: 'flat', awningHex: '#2a2c2e', awningText: { text: 'FLOW', letters: '#f2f0ea' }, terrace: true },
  'fondue-fondue-53352': null,
  'food-brothers-83027': { name: 'Food Brothers', frame: '#3a3d40', wall: '#7a4a38', fascia: '#3a8aa8', fasciaH: 0.45, text: 'FOOD BROTHERS', letters: '#e8f0f2', span: [0.6, 4.2], bays: 'd:0.6 W:1.6 B:0.2 W:0.9', heightM: 3.6 },
  'franggo-63278': null,
  'fujitora-61426': { name: 'Kaze', frame: '#ecebe6', wall: '#ecebe6', doorHex: '#b8282a', fascia: '#ecebe6', fasciaH: 0.5, text: 'KAZE RAMEN HOUSE', textAt: [1.4, 4.4], letters: '#2a2420', pattern: { kind: 'tiles', a: '#ecebe6', b: '#c8282a', on: 'fascia' }, span: [0.3, 5.5], bays: 'W W:1.6 W d:0.6', grid: [1, 2], heightM: 3.8 },
  // r25-i 2026-11-29, newest panorama: dark frame, grey flat awning.
  'fuku-ramen-63449': { name: 'Fuku Ramen', frame: '#2a2c2e', wall: '#9a5a44', plinth: '#c8c4bc', fascia: '#ecebe6', fasciaH: 0.3, text: '', span: [3.5, 5.9], bays: 'W', signs: [{ text: 'FUKU', x: [4, 5.2], z: [1.8, 2.2], letters: '#d8a040' }], heightM: 3.6, awning: 'flat', awningHex: '#4a4c50' },
  // Sheet 09.
  'full-moon-garden-74474': { name: 'Full Moon Garden', frame: '#3a3634', wall: '#d8d4cc', fascia: '#3a3634', fasciaH: 0.6, text: 'FULL MOON GARDEN', letters: '#e8f0f2', span: [0.4, 2.8], bays: 'D:0.9 W', sign: 'round', signHex: '#e8e4dc', signAt: 'right', heightM: 4.6 },
  'gaja-korean-bbq-bar-67636': { name: 'Gaja', frame: '#2a2c2e', wall: '#c8bfa8', buildingHex: '#c8bfa8', fascia: false, text: '', span: [2.2, 6.7], bays: 'W W W', grid: [1, 3], heightM: 5.4 },
  'gartine-75728': null,
  'gebr-hartering-82661': { name: 'Gebr. Hartering', frame: '#ecebe6', doorHex: '#2a2c2e', wall: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.3, text: '', span: [0.3, 6.1], bays: 'W:1.4 B:0.2 d:0.8 B:0.2 W:1.8 B:0.3 d:0.7', transom: true, signs: [{ text: 'TAKE AWAY', x: [0.6, 1.6], z: [2.0, 2.3], letters: '#f2efe8' }], heightM: 4.0 },
  'golden-thali-50442': { name: 'Golden Thali', frame: '#ecebe6', wall: '#ecebe6', pilaster: '#ecebe6', buildingHex: '#c8805a', fascia: '#e8e2cc', fasciaH: 0.25, text: '', span: [0, 8.0], bays: 'W:4.2 P:0.9 W', transom: true, heightM: 3.9 },
  'grieks-restaurant-plato-38635': { name: 'Plato', frame: '#d8d8d4', wall: '#d8d8d4', fascia: '#ecebe6', fasciaH: 0.6, text: 'PLATO', letters: '#2a5a9a', span: [5.0, 11.0], bays: 'W W W', grid: [2, 2], awning: 'canopy', awningHex: '#ecebe6', heightM: 4.6 },
  'hakata-senpachi-00201': { name: 'Hakata Senpachi', frame: '#ecebe6', doorHex: '#2a2c2e', wall: '#ecebe6', fascia: '#2a2c2e', fasciaH: 0.25, text: '', span: [1.2, 9.2], bays: 'W:1.7 B:0.4 W:3.6 B:0.4 D:1.5', grid: [3, 1], glass: '#5a4a38', awning: 'canopy', awningHex: '#3a4a3a', heightM: 3.7 },
  'hannekes-boom-38899': null,
  'hanoi-old-quarter-restaurant-65114': null,
  'hans-im-gluck-51814': { name: 'Hans im Glück', frame: '#1f2a24', wall: '#1f2a24', fascia: '#1f2a24', fasciaH: 0.4, text: '', span: [0, 8.4], bays: 'W W W W W', windows: 'arched', glass: '#4a3a30', terrace: true, heightM: 3.6 },
  'hap-hmm-63575': null,
  'hap-li-90676': { name: 'Hap Li', frame: '#ecebe6', wall: '#c8c4bc', fascia: '#c8c4bc', fasciaH: 0.3, text: '', span: [2.9, 6.8], bays: 'W', grid: [2, 1], glass: '#5a4a38', sign: 'square', signHex: '#e8e6e0', signAt: 'left', heightM: 3.4 },
  // r25-i 2026-11-29, newest panorama: oak frame, cream door and wall, dark flat awning, no board.
  'harmani-63659': { name: 'Harmani', frame: '#b89468', doorHex: '#ece6d6', wall: '#e6dcc8', pilaster: '#e6dcc8', fascia: false, text: '', span: [3.3, 10.1], bays: 'P:0.3 W:1.3 P:0.3 W:1.4 P:0.3 D:0.9 P:0.3 W:1.5 P:0.3', grid: [1, 2], heightM: 4, awning: 'flat', awningHex: '#2a2c2e' },
  // r25-i 2026-11-29, newest panorama: board GRILL / ETLIEKMEK, 4.7 m.
  'havzan-37053': { name: 'Havzan', frame: '#ecebe6', wall: '#2a2c2e', fascia: '#2a2c2e', fasciaH: 0.7, text: 'GRILL     ETLIEKMEK', letters: '#ecebe6', logo: { hex: '#b8282a', ring: '#7a1a1a' }, span: [0, 7], bays: 'W W W W', grid: [2, 2], heightM: 4.7 },
  'hawaiian-poke-bowl-37272': null,
  // r25-i 2026-11-29, newest panorama: white front, lime awning.
  'hayran-61341': { name: 'Hayran', frame: '#ecebe6', wall: '#ecebe6', pilaster: '#ecebe6', fascia: false, text: '', span: [0, 7.6], bays: 'W P:0.4 W P:0.4 W', grid: [2, 1], awning: 'flat', awningHex: '#a8d468', awningSegments: [{ x: [0, 2.3] }, { x: [2.7, 5] }, { x: [5.4, 7.6] }], heightM: 4.8 },
  // Sheet 10.
  'hinata-72121': null,
  'hoi-tin-77906': { name: 'Hoi Tin', frame: '#5a1f1a', doorHex: '#ecebe6', wall: '#4a2a20', plinth: '#b8282a', buildingHex: '#d8ccb0', fascia: '#5a1f1a', fasciaH: 0.5, text: 'HOI TIN', letters: '#e8c040', span: [2.6, 10.1], bays: 'B:0.3 W:2.2 B:0.4 d:1.0 B:0.4 W:2.2 B', grid: [2, 2], awning: 'tiled', awningHex: '#b8602a', sign: 'lamp', signAt: 'left', heightM: 4.5 },
  // r25-i 2026-11-29, newest panorama: white front, dark letters D&A HUMMUS BISTRO, mustard awning, clear glass.
  'hummus-bistro-d-a-73434': { name: "Hummus d'A", frame: '#ecebe6', wall: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.4, text: 'D&A HUMMUS BISTRO', letters: '#2a2c2e', span: [0.3, 3.6], bays: 'W D:0.8', awning: 'flat', awningHex: '#c8a040', heightM: 3.8 },
  'hunkar-restaurant-16023': { name: 'Hunkar', frame: '#2a2c2e', wall: '#2a2c2e', fascia: false, text: '', span: [0, 9.2], bays: 'W W W D:1.2 W W', grid: [2, 1], signs: [{ text: 'HUNKAR RESTAURANT', x: [2.9, 7.2], z: [3.9, 4.3], letters: '#e8e6e0', board: '#b8282a' }], awning: 'canopy', awningHex: '#3a3d40', terrace: true, plants: true, heightM: 3.6 },
  'ibericus-amsterdam-79660': { name: 'Ibericus', frame: '#a0602a', wall: '#a0602a', fascia: '#e8e6e0', fasciaH: 0.7, text: 'IBERICUS', letters: '#2a2c2e', span: [7.9, 12.3], bays: 'P:0.4 W P:0.4', transom: true, heightM: 5.0 },
  'il-delfino-blu-36816': null,
  // r25-i 2026-11-29, newest panorama: dark green awning lettered IL PRIMO.
  'il-primo-68332': { name: 'Il Primo', frame: '#ecebe6', doorHex: '#2a2c2e', wall: '#ecebe6', buildingHex: '#4a3a34', fascia: false, text: '', span: [4.9, 16.5], bays: 'd:0.8 B:0.5 C:1.8 B:0.4 W:1.0 d:0.8 B:0.5 W W:1.2 d:0.6 B', awning: 'flat', awningHex: '#1f2a24', awningText: { text: 'IL PRIMO', letters: '#e8e6e0' }, signs: [{ text: 'IL PRIMO PIZZERIA RISTORANTE', x: [6.5, 13], z: [4.1, 4.6], letters: '#e8e6e0' }], heightM: 4 },
  'il-sogno-08857': null,
  'il-tramezzino-68426': { name: 'Il Tramezzino', frame: '#4a2a1c', wall: '#4a2a1c', fascia: '#5a3020', fasciaH: 0.7, text: 'IL TRAMEZZINO', letters: '#e8e2d4', span: [0, 4.3], bays: 'W:2.9 D:0.9', glass: '#6a5438', heightM: 4.6 },
  // r25-i 2026-11-29, newest panorama: four punched windows between piers and an arched door.
  'impero-romano-52924': { name: 'Impero Romano', frame: '#2a2420', doorHex: '#2a2420', wall: '#ecebe6', fascia: '#2a2420', fasciaH: 0.35, text: 'IMPERO ROMANO', textAt: [5, 7.5], letters: '#d8c8a0', span: [0, 8.9], bays: 'B:0.4 W:1.1 B:0.5 W:1.1 B:0.5 W:1.1 B:0.5 W:1.1 B:0.6 C:1.6 B:0.4', grid: [2, 2], terrace: true, heightM: 4.6 },
  'incanto-79461': null,
  // r25-i 2026-11-29, newest panorama: black board, green letters, clear glass.
  'indrapura-78846': { name: 'Indrapura', frame: '#1d1d1f', wall: '#1d1d1f', fascia: '#1d1d1f', fasciaH: 0.9, text: 'RESTAURANT INDRAPURA', letters: '#2e8a4a', span: [0, 8.7], bays: 'W W W W W', grid: [1, 2], transom: true, heightM: 5 },
  'insieme-71619': { name: 'Insieme', frame: '#ecebe6', wall: '#7a4a38', fascia: false, text: '', span: [6.9, 12.4], bays: 'W:2.4 W:1.2 d:0.6 W', transom: true, grid: [3, 1], signs: [{ text: 'INSIEME', x: [7.6, 10.6], z: [4.0, 4.5], letters: '#ecebe6' }], awning: 'canopy', awningHex: '#2a2c2e', heightM: 3.8 },
  'instock-amsterdam-69762': null,
  'isshin-59354': { name: 'Isshin', frame: '#ecebe6', wall: '#ecebe6', plinth: '#2a2c2e', fascia: '#ecebe6', fasciaH: 0.3, text: '', span: [0, 4.8], bays: 'd:0.7 B:0.6 W:2.6 B', signs: [{ text: 'ISSHIN', x: [2.2, 3.2], z: [1.8, 2.2], letters: '#2a2c2e' }], sign: 'square', signHex: '#ecebe6', signAt: 'right', heightM: 3.5 },
  'italia-oggi-71755': { name: 'Italia Oggi', frame: '#1d1d1f', doorHex: '#1d1d1f', wall: '#ecebe6', pilaster: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.5, text: '', span: [0.8, 5.5], bays: 'd:0.6 P:0.2 W:2.3 P:0.2 d:0.6', windows: 'arched', signs: [{ text: 'RISTORANTE', x: [1.7, 3.3], z: [2.4, 2.7], letters: '#d8d4cc' }], plants: true, heightM: 4.6 },
  // Sheet 11.
  'jen-s-bing-81194': { name: "Jen's Bing", frame: '#ece6d6', doorHex: '#ece6d6', wall: '#ece6d6', fascia: false, text: '', span: [0.6, 4.2], bays: 'W:2.3 B:0.2 d:0.7 B', glass: '#6a5438', awning: 'flat', awningHex: '#c8c4b8', heightM: 3.9 },
  'jinso-07340': { name: 'Jinso', frame: '#2a2c2e', wall: '#2a2c2e', fascia: false, text: '', span: [0, 8.9], bays: 'W W W W W W', grid: [2, 2], terrace: true, heightM: 4.4, facade: { outline: [[0, 6.5], [8.9, 6.5]], hex: '#3a3c40', windows: [{ xs: [1.5, 4.45, 7.4], rows: [[4.6, 6.2]], w: 2.6, frameHex: '#2a2c2e' }] } },
  'joselito-tapas-79619': { name: 'Joselito', frame: '#1f2a24', wall: '#1f2a24', fascia: '#1f2a24', fasciaH: 0.4, text: '', span: [1.0, 4.8], bays: 'W D:0.9 W', grid: [2, 2], signs: [{ text: 'JOSELITO', x: [1.8, 3.4], z: [2.2, 2.6], letters: '#d8d4cc' }], plants: true, heightM: 3.8 },
  // r25-i 2026-11-29, newest panorama: off-white flat awning.
  'jun-93249': { name: 'Jun', frame: '#5a2a1c', doorHex: '#5a2a1c', wall: '#5a2a1c', fascia: '#ecebe6', fasciaH: 0.2, text: '', span: [1.9, 5.7], bays: 'd:0.6 W W:1.6', transom: true, glass: '#5a4a38', heightM: 3.6, awning: 'flat', awningHex: '#e8e4dc' },
  'kaagman-kortekaas-69080': null,
  'kafe-kontrast-36508': { name: 'Things I Like', frame: '#1d1d1f', wall: '#1d1d1f', fascia: '#1d1d1f', fasciaH: 0.7, text: 'THINGS I LIKE THINGS I LOVE', letters: '#d8d4cc', span: [7.6, 13.8], bays: 'W D:1.0 W', terrace: true, heightM: 4.4 },
  'kamasutra-78550': { name: 'Kamasutra', frame: '#2a2c2e', wall: '#3a3634', fascia: false, text: '', span: [2.7, 4.9], bays: 'W', sign: 'square', signHex: '#c8282a', signAt: 'left', heightM: 3.6 },
  // r25-i 2026-11-29, newest panorama: dark front, white INDIAN AND NEPALESE RESTAURANT board, white door.
  'kathmandu-kitchen-15728': { name: 'Kathmandu Kitchen', frame: '#2a2c2e', doorHex: '#ecebe6', wall: '#3a3c3e', fascia: '#2a2c2e', fasciaH: 0.5, text: 'INDIAN AND NEPALESE RESTAURANT', letters: '#ecebe6', span: [0, 2.8], bays: 'C:1.6 W', heightM: 3.6 },
  // r25-i 2026-11-29, newest panorama: black board and frame.
  'kebaphan-69641': { name: 'Kebaphan', frame: '#1d1d1f', wall: '#2a2c2e', fascia: '#1d1d1f', fasciaH: 0.7, text: 'KEBAPHAN', letters: '#f2efe8', span: [0, 5.4], bays: 'W D:1.0 W', heightM: 3.9 },
  'kebec-corner-13694': null,
  'kerkzicht-29775': { name: 'Kerkzicht', frame: '#2a2420', doorHex: '#e8e2d4', wall: '#8a4a3a', plinth: '#e8e4dc', fascia: false, text: '', span: [0, 8.2], bays: 'B:0.8 W:1.0 B:0.4 W:1.0 B:0.9 C:1.2 B:0.6 W:1.1 B', rollers: '#2f4a38', awning: 'scalloped', awningHex: '#ece6d6', terrace: true, heightM: 4.3, facade: { outline: [[0, 4.3], [8.2, 4.3]], hex: '#8a4a3a', topM: 4.3, slabs: [{ outline: [[0, 4.3], [2.6, 5.6], [5.9, 5.6], [8.2, 4.5], [8.2, 4.3]], hex: '#4a2e2c', out0: -1.2, out1: -0.8 }, { outline: [[2.6, 4.3], [2.6, 6.6], [4.25, 7.1], [5.9, 6.6], [5.9, 4.3]], hex: '#8a4a3a', out0: -0.6, out1: -0.2 }], windows: [{ xs: [3.6, 4.85], rows: [[5.0, 6.0]], w: 0.45, frameHex: '#e8e2d4' }] } },
  'kilimanjaro-37317': { name: 'Kilimanjaro', frame: '#ecebe6', wall: '#ecebe6', plinth: '#e3c020', fascia: '#ecebe6', fasciaH: 0.5, text: 'KILIMANJARO', letters: '#2a5aa8', span: [0, 4.3], bays: 'W D:0.8', heightM: 3.6 },
  'kim-s-so-18480': { name: "Kim's So", frame: '#2a2c2e', wall: '#7a4a3c', fascia: false, text: '', span: [8.7, 26.2], bays: 'W:2.6 B:0.7 W:2.6 B:0.8 W:2.6 B:0.8 W:2.6 B:0.8 W:2.6 B', grid: [2, 1], awning: 'box', awningHex: '#1d1d1f', awningText: { text: '', letters: '#d8d4cc' }, awningSegments: [{ x: [8.7, 11.3], text: 'BAKKERIJ' }, { x: [12.0, 14.6], text: 'ONTBIJT LUNCH' }, { x: [15.4, 18.0], text: 'COFFEE BEER WINE' }, { x: [18.8, 21.4], text: 'BAKERY' }, { x: [22.2, 24.8], text: 'BREAKFAST' }], heightM: 3.6 },
  'klein-breda-78942': { name: 'Klein Breda', frame: '#1f2a2a', wall: '#1f2a2a', buildingHex: '#8a5a44', fascia: false, text: '', span: [0, 4.1], bays: 'W W', grid: [3, 4], terrace: true, heightM: 6.2 },
  'koeah-75819': { name: 'Koeah', frame: '#2a2c2e', wall: '#8a8480', buildingHex: '#8a5a44', fascia: false, text: '', span: [16.5, 21.9], bays: 'W:1.4 B:0.4 D:0.9 B:0.4 W', grid: [2, 1], heightM: 4.6 },
  'kokohili-01213': { name: 'Kokohili', frame: '#b8282a', wall: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.5, text: 'JAP. TEPPAN YAKI GRILL HOT POT  RESTAURANT KOKOHILI', letters: '#2a2c2e', span: [0.4, 12.2], bays: 'W W W W W W B:0.3 D:1.0 B', grid: [2, 1], awning: 'dutch', awningHex: '#9a2a3a', awningOver: [7, 7], heightM: 4.1 },
  // Sheet 12.
  // r25-i 2026-11-29, newest panorama: white board, navy letters.
  'kreeftenbar-12628': { name: 'Kreeftenbar', frame: '#2a2c2e', wall: '#8a6a5a', fascia: '#ecebe6', fasciaH: 0.6, text: 'KREEFTENBAR', letters: '#2a3a6a', span: [3.2, 12.8], bays: 'W P:0.6 W W', grid: [2, 1], banner: { hex: '#5a3a7a' }, heightM: 4.2 },
  // r25-i 2026-11-29, newest panorama: white board KRUA BUPPHA in dark letters.
  'kruabuppha-87294': { name: 'Kruabuppha', frame: '#2a2c2e', wall: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.45, text: 'KRUA BUPPHA', textAt: [3.3, 7.1], letters: '#3a3c40', span: [2.5, 7.1], bays: 'D:0.9 W', grid: [2, 1], heightM: 4.6 },
  'kyo-82963': { name: 'Kyo', frame: '#6b1f22', doorHex: '#6b1f22', wall: '#ece6d6', pilaster: '#ece6d6', fascia: '#ece6d6', fasciaH: 0.2, text: '', span: [0, 4.9], bays: 'W:1.3 P:0.3 C:1.4 P:0.3 d:0.9', transom: true, heightM: 4.0 },
  'la-brasa-67816': null,
  'la-bruschetta-87323': null,
  'la-cacerola-71888': { name: 'La Cacerola', frame: '#1d1d1f', wall: '#7a4a38', fascia: false, text: '', span: [0, 4.8], bays: 'd:0.7 B:0.3 W:1.2 B:0.6 W:1.2 B', grid: [3, 3], plants: true, heightM: 4.4 },
  'la-cantina-79571': null,
  'la-fucina-81789': { name: 'La Fucina', frame: '#3a3d40', wall: '#3a3d40', fascia: '#3a3d40', fasciaH: 0.45, text: 'LA FUCINA', letters: '#d8d4cc', span: [0.2, 5.6], bays: 'W:3.1 D:0.8 W:0.6 d:0.7', terrace: true, heightM: 3.7 },
  // r25-i 2026-11-29: business gone (now Comestibles); shop-templates.json (OSM 2026-11-14) still draws its eatery template with the old name.
  'la-maschera-68857': null,
  'la-oliva-pintxos-y-vinos-72953': { name: 'La Oliva', frame: '#1d1d1f', doorHex: '#1d1d1f', wall: '#2a2c2e', pilaster: '#e8e2d4', fascia: false, text: '', span: [9.0, 13.1], bays: 'P:0.3 W P:0.3 B', grid: [2, 3], sign: 'square', signHex: '#1f5a32', signAt: 'left', heightM: 3.6 },
  'la-paella-78816': { name: 'La Paella', frame: '#e8e2d4', wall: '#2a2c2e', fascia: '#2a2c2e', fasciaH: 0.4, text: '', span: [0.6, 4.0], bays: 'W:1.0 W:1.0 B:0.3 d:0.6', signs: [{ text: 'LA PAELLA', x: [1.0, 2.6], z: [2.1, 2.5], letters: '#d8a030' }], heightM: 3.5 },
  // r25-i 2026-11-29, newest panorama: royal-blue front, white awning.
  'la-perla-72878': { name: 'La Perla', frame: '#23408a', doorHex: '#23408a', wall: '#23408a', fascia: '#23408a', fasciaH: 0.4, text: '', span: [0.6, 8.4], bays: 'W:2.9 B:0.3 d:0.8 C:1.4 B:0.3 W:1.6', grid: [3, 2], awning: 'scalloped', awningHex: '#ecebe6', awningOver: [0, 0], plants: true, heightM: 4 },
  // r25-i 2026-11-29, newest panorama: one brown PIZZERIA LA PIAZZA board over the window.
  'la-piazza-65128': { name: 'La Piazza', frame: '#2a2420', wall: '#8a8078', pilaster: '#8a8078', fascia: false, text: '', span: [0, 7.5], bays: 'W:5.4 P:1.2 B', grid: [2, 2], glass: '#5a4a38', signs: [{ text: 'PIZZERIA LA PIAZZA', x: [1.5, 4.4], z: [4.1, 4.6], letters: '#e8dcc0', board: '#4a2a1e' }], heightM: 6.4 },
  'la-polpetta-31526': { name: 'La Polpetta', frame: '#2a2c2e', wall: '#2a2c2e', fascia: '#2a2c2e', fasciaH: 0.5, text: 'LA POLPETTA', letters: '#e8e6e0', logo: { hex: '#c8282a' }, span: [0.9, 6.2], bays: 'W D:0.9 W', heightM: 3.4 },
  'la-reinita-empanadas-73572': null,
  'la-roma-81243': { name: 'La Roma', frame: '#ecebe6', doorHex: '#2a2c2e', wall: '#8a8a86', plinth: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.6, text: '', span: [0.2, 4.8], bays: 'd:0.8 B:0.3 W:2.4 B:0.2 d:0.6', signs: [{ text: 'TAKE AWAY AFHALEN', x: [1.9, 3.6], z: [1.9, 2.3], letters: '#c8282a', board: '#ecebe6' }], heightM: 4.0 },
  // Sheet 13.
  'la-ruelle-54949': { name: 'La Ruelle', frame: '#2a2c2e', doorHex: '#2a2c2e', wall: '#ece6d6', buildingHex: '#7a4a38', fascia: '#ece6d6', fasciaH: 0.5, text: "O'TOOLE", textH: 0.18, letters: '#6a6a66', span: [0.3, 4.8], bays: 'W C:1.2 W', grid: [3, 3], plants: true, heightM: 4.6 },
  // r25-i 2026-11-29, newest panorama: now KRULL: red flat awning lettered KRULL, dark frame.
  'ladybird-fried-chicken-54143': { name: 'Café Krull', frame: '#2a2c2e', wall: '#e8e2cc', buildingHex: '#e8e2cc', fascia: false, text: '', span: [2, 10.6], bays: 'W W W', grid: [1, 2], awning: 'flat', awningHex: '#c8283a', terrace: true, heightM: 5, awningText: { text: 'KRULL', letters: '#f2f0ea' } },
  'le-4-stagioni-57247': null,
  'le-sud-76570': null,
  'lemoene-33308': null,
  'leonardo-s-ravioli-bar-59331': { name: "Leonardo's", frame: '#1d1d1f', wall: '#1d1d1f', fascia: '#1d1d1f', fasciaH: 0.3, text: '', span: [2.7, 10.7], bays: 'B:1.3 W B:0.9', rollers: '#c8ccd0', graffiti: ['#e8a030', '#1d1d1f', '#f2efe8', '#d87820'], heightM: 3.6 },
  'les-zazous-79884': null,
  'leziz-71219': { name: 'Leziz', frame: '#2a2c2e', wall: '#e8e6e0', fascia: '#e8e6e0', fasciaH: 0.6, text: 'LEZIZ RESTAURANT', letters: '#2a2c2e', span: [18.4, 24.8], bays: 'W', grid: [4, 1], glass: '#3a3a5a', plants: true, heightM: 4.0 },
  'little-chinatown-asian-cuisine-19312': null,
  'little-saigon-68107': { name: 'Little Saigon', frame: '#1d1d1f', wall: '#a8acb0', buildingHex: '#a8acb0', fascia: false, text: '', span: [0.3, 5.0], bays: 'W:2.4 C:0.9 B:0.2 d:0.8 B', grid: [3, 2], signs: [{ text: 'LITTLE SAIGON', x: [0.5, 3.0], z: [4.1, 4.9], letters: '#5a2a1c', board: '#e8e4dc' }], heightM: 4.6 },
  'lloyd-hotel-18149': null,
  'lokaal-van-de-stad-40908': { name: 'Lokaal van de Stad', frame: '#3a2a22', wall: '#6a3a2a', fascia: false, text: '', span: [0.6, 11.7], bays: 'd:0.6 W W:1.2 B:0.3 W W W W', grid: [2, 1], awning: 'flat', awningHex: '#3a4a32', awningSegments: [{ x: [0.6, 5.6] }, { x: [5.9, 11.7] }], terrace: true, plants: true, heightM: 3.8 },
  // r25-i 2026-11-29: business gone (now Stach); shop-templates.json (OSM 2026-11-14) still draws its eatery template with the old name.
  'lombardo-s-77099': null,
  'long-pura-70087': { name: 'Long Pura', frame: '#2a2c2e', doorHex: '#7a2a20', wall: '#2a2c2e', fascia: '#2a2c2e', fasciaH: 0.8, text: 'LONG PURA', letters: '#d8a030', text2: 'RESTAURANT', span: [0, 4.1], bays: 'W:2.2 B:0.3 d:0.8 B', glass: '#5a4a38', heightM: 4.4 },
  'loulou-pizzabar-57281': { name: 'Loulou', frame: '#1d1d1f', doorHex: '#1d1d1f', wall: '#6a3a2a', fascia: false, text: '', span: [3.0, 17.5], bays: 'B:0.9 C:1.8 B:4.4 W:1.7 B:0.5 W:1.7 B', windows: 'arched', glass: '#3a3434', plants: true, heightM: 3.6 },
  'lucca-due-80345': { name: 'Lucca Due', frame: '#4a1a14', doorHex: '#4a1a14', wall: '#4a1a14', fascia: '#4a1a14', fasciaH: 0.4, text: '', span: [0.3, 6.6], bays: 'P:0.3 d:0.8 W W P:0.3 d:0.8', transom: true, glass: '#5a4a38', lanterns: true, heightM: 4.3 },
  // Sheet 14.
  'lucius-75671': { name: 'Lucius', frame: '#1f2a2a', wall: '#1f2a2a', fascia: '#1f2a2a', fasciaH: 0.3, text: '', span: [0.8, 5.6], bays: 'W D:0.9 W', grid: [2, 2], heightM: 3.6 },
  'lucky-house-73005': { name: 'Lucky House', frame: '#ece6d6', doorHex: '#1f3a2a', wall: '#ece6d6', buildingHex: '#3a3634', fascia: '#ece6d6', fasciaH: 0.4, text: '', span: [0.2, 4.5], bays: 'd:0.8 B:0.2 W:2.2 B:0.2 d:0.6', grid: [4, 3], heightM: 3.8 },
  'luna-73311': { name: 'Luna', frame: '#6b1f22', doorHex: '#6b1f22', wall: '#5a2a24', fascia: '#3a2a22', fasciaH: 0.5, text: 'LUNA', textH: 0.2, letters: '#d8d4cc', span: [0.6, 4.0], bays: 'W:1.8 D:0.8 B', grid: [2, 2], sign: 'round', signHex: '#2f7a3a', signAt: 'right', heightM: 3.9 },
  // r25-i 2026-11-29, newest panorama: dark frame, no awning.
  'lupe-72083': { name: 'Lupe', frame: '#2a2c2e', wall: '#2a2c2e', fascia: false, text: '', span: [0.5, 8.2], bays: 'W:3.0 W:0.9 D:0.8 W W', grid: [2, 2], terrace: true, heightM: 3.6 },
  'made-s-warung-26789': { name: "Made's Warung", frame: '#9a5a22', doorHex: '#9a5a22', wall: '#3a2a22', fascia: '#3a2a22', fasciaH: 0.3, text: '', span: [0.5, 5.8], bays: 'W:0.8 W:3.3 D:0.9', transom: true, glass: '#5a4a38', signs: [{ text: "MADE'S WARUNG", x: [2.0, 3.6], z: [2.2, 2.5], letters: '#e8c040', board: '#4a2a14' }], plants: true, heightM: 4.0 },
  'maenaam-thai-75826': { name: 'Maenaam', frame: '#ece6d6', doorHex: '#1d1d1f', wall: '#3a3634', fascia: false, text: '', span: [0.5, 5.4], bays: 'd:0.8 B:0.3 C:1.8 B:0.3 W:0.8 B', heightM: 3.5, facade: { outline: [[0, 7.0], [6.0, 7.0]], hex: '#3a3634', windows: [{ xs: [1.0, 2.6, 4.4], rows: [[4.6, 6.0]], w: 0.8, frameHex: '#ece6d6' }] }, shutters: '#b8282a' },
  // r25-i 2026-11-29, newest panorama: teal-green awning.
  'makachi-64043': { name: 'Mercer', frame: '#2a2c2e', wall: '#ecebe6', buildingHex: '#ecebe6', pilaster: '#ecebe6', fascia: false, text: '', span: [0, 15.7], bays: 'W:3.1 P:0.9 W:6.6 P:0.8 W', awning: 'flat', awningHex: '#1f6a5a', awningText: { text: '', letters: '#f2efe8' }, awningSegments: [{ x: [0, 3.1], text: 'MERCER' }, { x: [4, 10.6], text: 'MERCER' }, { x: [11.4, 15.7], text: 'MERCER' }], heightM: 3.8 },
  'mama-makan-43487': { name: 'Mama Makan', frame: '#8a8a86', wall: '#e3d8a0', pilaster: '#e3d8a0', buildingHex: '#e3d8a0', fascia: false, text: '', span: [0.6, 22.4], bays: 'P:1.0 W:2.6 P:1.5 W:2.6 P:1.5 W:2.6 P:1.5 W:2.6 P:1.5 W:2.6 P:1.5 W', glass: '#4a5a58', plants: true, heightM: 3.6 },
  'mamas-tapas-63129': { name: 'Viswinkel Tol', frame: '#ecebe6', wall: '#ecebe6', buildingHex: '#ecebe6', fascia: false, text: '', span: [4.6, 12.0], bays: 'W W W', glass: '#5a4a38', awning: 'flat', awningHex: '#c8282a', awningText: { text: 'VISWINKEL TOL', letters: '#f2efe8' }, sign: 'square', signHex: '#c8282a', signAt: 'left', heightM: 3.6 },
  'mangia-pizza-centrum-75482': null,
  // r25-i 2026-11-29, newest panorama: charcoal front.
  'mangiancora-65866': { name: 'Mangiancora', frame: '#2e3236', doorHex: '#2e3236', wall: '#2e3236', fascia: '#2e3236', fasciaH: 0.4, text: '', span: [0, 4.7], bays: 'W:1.1 C:1.4 W:1.1 d:0.7', transom: true, signs: [{ text: 'PIZZERIA', x: [2.7, 3.7], z: [2.1, 2.35], letters: '#ecebe6' }], sign: 'square', signHex: '#2e3236', signAt: 'left', heightM: 4 },
  'maris-piper-brasserie-36608': { name: 'Maris Piper', frame: '#1d1d1f', wall: '#1d1d1f', fascia: false, text: '', span: [0, 10.6], bays: 'W W W W W W', grid: [2, 2], glass: '#5a4a38', awning: 'canopy', awningHex: '#b8b8b4', heightM: 3.1 },
  'marmaris-grill-pizza-73393': null,
  'maydanoz-56807': { name: 'Maydanoz', frame: '#2a2c2e', wall: '#2a2c2e', fascia: '#2a2c2e', fasciaH: 0.6, text: 'MAYDANOZ', letters: '#5fa58a', span: [0, 6.1], bays: 'W:1.2 D:0.9 W W', grid: [2, 2], awning: 'striped', awningHex: '#3a3a3a', awningHex2: '#d8d4cc', heightM: 4.0 },
  'mchi-42337': null,
  'meghna-78969': { name: 'Meghna', frame: '#3a1a1a', doorHex: '#3a1a1a', wall: '#3a1a1a', fascia: false, text: '', span: [0, 2.7], bays: 'W:1.9 d:0.8', signs: [{ text: 'MEGHNA', x: [0.4, 1.8], z: [2.4, 2.8], letters: '#d8d4cc' }], heightM: 3.6 },
  // Sheet 15.
  'men-impossible-69882': { name: 'Men Impossible', frame: '#2a2420', doorHex: '#2a2420', wall: '#2a2c2e', fascia: '#2a2c2e', fasciaH: 0.3, text: '', span: [0.2, 4.9], bays: 'd:1.1 B:0.4 W:2.3 B', transom: true, glass: '#5a4a38', heightM: 3.8 },
  'merza-45331': { name: 'Merza', frame: '#2a2c2e', wall: '#c8c4b8', fascia: false, text: '', span: [0, 3.9], bays: 'W', awning: 'flat', awningHex: '#2a3a7a', terrace: true, heightM: 3.4 },
  'mesken-56710': { name: 'Twenty-Seven', frame: '#2a2420', wall: '#e8e2d4', fascia: false, text: '', span: [0, 18.9], bays: 'B:3.8 W:1.4 W:1.4 W:1.4 B:1.5 W W W', grid: [1, 2], awning: 'box', awningHex: '#8a1f22', awningText: { text: 'STREET FOOD  TWENTY-SEVEN  BAR COCKTAILS LONGDRINKS BEERS  MILKSHAKES', letters: '#f2efe8' }, terrace: true, heightM: 4.0 },
  'middl-eat-67960': { name: "Middl'Eat", frame: '#ece6d6', doorHex: '#ece6d6', wall: '#ece6d6', fascia: '#ece6d6', fasciaH: 0.4, text: "MIDDL'EAT", letters: '#c8282a', span: [0, 4.1], bays: 'W:2.4 d:0.8 B', awning: 'flat', awningHex: '#3a4a3a', heightM: 4.0 },
  'miko-s-28387': null,
  'mima-09184': { name: 'Mima', frame: '#2a2c2e', wall: '#8a4a3c', pilaster: '#8a4a3c', buildingHex: '#8a4a3c', fascia: false, text: '', span: [1.7, 21.3], bays: 'P:0.7 W:2.4 P:1.6 W:2.4 P:1.6 W:2.4 P:1.0 W:2.4 P:0.8 W:2.4 P:0.8 W:2.4 P:0.5', grid: [3, 3], heightM: 6.3 },
  'mirchi-63270': null,
  // r25-i 2026-11-29, newest panorama: grey stone base, navy frames.
  'miri-mary-83742': { name: "Renato's", frame: '#1f2f5a', wall: '#9c9e9a', pilaster: '#9c9e9a', fascia: '#9c9e9a', fasciaH: 0.3, text: '', span: [0, 12.6], bays: 'W:2.2 B:2.2 W:1.4 P:0.6 C:1.6 P:0.9 W', grid: [1, 2], rollers: '#3a4a6a', signs: [{ text: "RENATO'S", x: [8.4, 9.9], z: [3.75, 4.05], letters: '#2a2c2e', board: '#ece6d6' }], heightM: 4.6 },
  // r25-i 2026-11-29, newest panorama: blue flat awning lettered DE PIJP.
  'moak-pancakes-19677': { name: 'Moak', frame: '#ecebe6', doorHex: '#ecebe6', wall: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.6, text: '', span: [0.8, 5.9], bays: 'd:0.8 B:0.4 W W', transom: true, heightM: 4, awning: 'flat', awningHex: '#2a44b0', awningText: { text: 'DE PIJP', letters: '#f2f0ea' } },
  // r25-i 2026-11-29, newest panorama: brown frames, square windows, dark canopy, terrace; no WATSON sign.
  'moche-67178': { name: 'Moche', frame: '#6a4028', doorHex: '#6a4028', wall: '#c89a5a', fascia: false, text: '', span: [0.4, 6.5], bays: 'D:1.0 B:0.5 W:2.6 B:0.4 D:1.0', heightM: 4, awning: 'canopy', awningHex: '#2a2c2e', terrace: true },
  // r25-i 2026-11-29, newest panorama: teal frames, stone wall, off-white awning, no board.
  'mogu-amsterdam-89620': { name: 'Mogu', frame: '#1f8a8a', doorHex: '#1f8a8a', wall: '#b8b0a0', fascia: false, text: '', span: [0.5, 5.6], bays: 'W:2.4 B:0.2 d:0.6 B:0.4 W:1.0 B', heightM: 3.6, awning: 'flat', awningHex: '#e8e4dc' },
  // r25-i 2026-11-29, newest panorama: white front and board, red MOMO.
  'momo-tibet-57116': { name: 'Momo Tibet', frame: '#ecebe6', wall: '#ecebe6', fascia: '#ecebe6', text: 'MOMO', span: [0, 5.1], bays: 'd:0.7 W:2.4 B:0.3 d:0.8', heightM: 4.4, fasciaH: 0.6, letters: '#b8282a' },
  'mont-blanc-66374': { name: 'Mont Blanc', frame: '#2a2c2e', wall: '#2a2c2e', pilaster: '#e8e2cc', fascia: '#e8e2cc', fasciaH: 0.3, text: '', span: [0.8, 5.6], bays: 'P:0.3 W P:0.3 W P:0.3 W P:0.3', grid: [2, 2], heightM: 3.5 },
  'moon-68473': null,
  'moshik-06274': { name: '&samhoud', frame: '#a89a80', wall: '#4a4440', fascia: false, text: '&SAMHOUD', textAt: [10.5, 13.6], letters: '#f2f0ea', logo: { hex: '#2a5a9a' }, span: [0, 20.2], bays: 'W:3.8 B:0.8 W:2.4 W:2.4 B:1.0 D:2.0 W:1.6 B:0.9 W W', grid: [1, 1], heightM: 4.6 },
  'mount-everest-05308': { name: 'Hira', frame: '#6a6c6e', wall: '#ecebe6', buildingHex: '#8a5a44', fascia: '#e89a4a', fasciaH: 0.8, text: 'HIRA', textAt: [12.1, 16.6], letters: '#c8282a', span: [11.8, 17.0], bays: 'W D:1.3 W', heightM: 4.6 },
  // Sheet 16.
  'mr-gyoza-61236': { name: 'Mr Gyoza', frame: '#ece6d6', wall: '#7a4a38', fascia: false, text: '', span: [8.0, 12.9], bays: 'W', grid: [3, 2], transom: true, heightM: 4.1 },
  'mr-sushi-54293': { name: 'Mr. Sushi', frame: '#1d1d1f', wall: '#1d1d1f', fascia: '#1d1d1f', fasciaH: 0.5, text: 'MR. SUSHI', letters: '#f2efe8', span: [0, 4.5], bays: 'W D:0.9 W', glass: '#3a2a2a', heightM: 3.6 },
  // r25-i 2026-11-29: business gone (now a tattoo-removal studio); shop-templates.json (OSM 2026-11-14) still draws its eatery template with the old name.
  'muang-thai-66837': null,
  'mudavim-58188': null,
  'my-surinaamse-broodjes-36700': { name: 'Surinaamse', frame: '#c8ccd0', wall: '#c8ccd0', fascia: '#2f8a4a', fasciaH: 1.2, text: 'SURINAAMSE', letters: '#f2f0ea', span: [0, 4.0], bays: 'W', rollers: '#c8ccd0', plants: true, heightM: 4.3 },
  'mythos-69645': { name: 'Mythos', frame: '#ecebe6', doorHex: '#ecebe6', wall: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.3, text: 'MYTHOS', textH: 0.2, letters: '#2a5aa8', span: [1.0, 4.0], bays: 'd:0.9 B:0.2 W', grid: [2, 2], sign: 'round', signHex: '#2a4a8a', signAt: 'right', heightM: 3.4 },
  'naa-thai-63810': { name: 'Naa Thai', frame: '#e8e6e0', wall: '#e8e6e0', fascia: '#e8e6e0', fasciaH: 0.5, text: '', span: [6.9, 12.0], bays: 'W', rollers: '#8a8c8e', awning: 'flat', awningHex: '#9a2a24', heightM: 4.6 },
  'nap-amsterdam-83408': null,
  'nara-nara-81960': { name: 'Nara Nara', frame: '#8fc8b0', wall: '#8fc8b0', fascia: '#ecebe6', fasciaH: 0.9, pattern: { kind: 'zebra', a: '#ecebe6', b: '#1d1d1f', on: 'fascia' }, text: '', span: [0, 15.5], bays: 'W:2.7 P:0.6 W:6.9 B:2.1 W', grid: [2, 1], signs: [{ text: 'LOCAL', x: [4.0, 6.0], z: [1.9, 2.4], letters: '#ecebe6' }], heightM: 4.6 },
  'nefis-etli-ekmek-59658': { name: 'Nefis', frame: '#ecebe6', doorHex: '#ecebe6', wall: '#2a2c2e', fascia: false, text: '', span: [0, 5.2], bays: 'W:1.9 C:1.4 W', grid: [2, 2], awning: 'canopy', awningHex: '#9a1f2a', terrace: true, heightM: 4.0 },
  'nikotin-19058': { name: 'Mok', frame: '#1d1d1f', wall: '#c8c4bc', pilaster: '#c8c4bc', buildingHex: '#c8c4bc', fascia: false, text: '', span: [0.6, 16.4], bays: 'W:4.4 P:0.9 W:4.4 P:0.8 W', windows: 'arched', grid: [5, 2], signs: [{ text: 'MOK', x: [7.6, 8.8], z: [2.0, 2.4], letters: '#e8e6e0' }], terrace: true, heightM: 3.6, facade: { outline: [[0, 6.8], [16.4, 6.8]], hex: '#c8c4bc', windows: [{ xs: [3.0, 8.4, 13.7], rows: [[4.2, 6.2]], w: 4.2, frameHex: '#1d1d1f' }] } },
  'nk-thai-noodles-68178': { name: 'Thai Corner', frame: '#ecebe6', doorHex: '#8a4a28', wall: '#ecebe6', fascia: false, text: '', span: [1.5, 5.9], bays: 'W:3.4 D:0.9', awning: 'flat', awningHex: '#ecebe6', signs: [{ text: 'THAI CORNER', x: [2.2, 4.0], z: [1.9, 2.3], letters: '#f2efe8' }], heightM: 3.6 },
  'nnea-pizza-66802': { name: 'NNea', frame: '#1f3a8a', doorHex: '#1f3a8a', wall: '#1f3a8a', fascia: '#1f3a8a', fasciaH: 0.6, text: '', span: [0.3, 4.8], bays: 'W:2.6 B:0.2 W:0.6 D:0.9', signs: [{ text: 'NNEA', x: [0.6, 2.2], z: [1.4, 1.9], letters: '#ecebe6' }], heightM: 4.0 },
  // r25-i 2026-11-29, newest panorama: orange frames and awning.
  'no-man-s-art-gallery-94050': { name: "No Man's Art", frame: '#c8502a', doorHex: '#c8502a', wall: '#ecebe6', fascia: false, text: '', span: [0.4, 5], bays: 'W:1.6 D:0.8 W', transom: true, grid: [2, 1], awning: 'flat', awningHex: '#d8582a', heightM: 4.6 },
  'noemi-37240': null,
  'nom-nom-vietnamese-foodshop-73355': null,
  // Sheet 17.
  // r25-i 2026-11-29, newest panorama: oxblood front, NONNA board.
  'nonna-06423': { name: 'Nonna', frame: '#5a1f24', doorHex: '#5a1f24', wall: '#7a4434', fascia: '#4a1a20', fasciaH: 0.6, text: 'NONNA', textH: 0.2, letters: '#d8d4cc', span: [0, 12.8], bays: 'W:1.8 B:0.5 W:1.8 B:0.5 W:1.8 B:0.6 C:1.4 B:0.4 W:2.4 B:0.4 d:0.6', grid: [2, 2], sign: 'lamp', signAt: 'right', heightM: 4 },
  'northeast-kitchen-67017': { name: 'Arie', frame: '#2a2c2e', wall: '#e8e6e0', buildingHex: '#e8e6e0', fascia: false, text: '', span: [16.6, 24.1], bays: 'W B:0.8 W B:0.8 W', grid: [1, 2], heightM: 4.4 },
  'nyonya-78393': { name: 'Coffeeshop Goa', frame: '#1d1d1f', wall: '#1d1d1f', fascia: '#1d1d1f', fasciaH: 1.2, text: 'COFFEESHOP', letters: '#e8e6e0', span: [0, 11.3], bays: 'W W D:1.0 W', glass: '#2a2c2e', heightM: 5.4 },
  'o-bistro-68625': { name: 'O Bistro', frame: '#ecebe6', doorHex: '#ecebe6', wall: '#ecebe6', fascia: '#2f5a3a', fasciaH: 0.3, text: 'BISTRO', textH: 0.18, letters: '#d8d4cc', span: [0, 5.7], bays: 'W:0.8 d:0.8 W W:1.0 B:0.3 d:0.9 B', transom: true, heightM: 3.8 },
  'o-mai-vietnamees-restaurant-78850': { name: "O'Mai", frame: '#1d1d1f', wall: '#ece6d6', buildingHex: '#ece6d6', fascia: '#ece6d6', fasciaH: 0.5, text: '', span: [0, 9.0], bays: 'W:2.4 B:0.3 W:3.3 B:0.6 d:0.7 B', lanterns: false, sign: 'lamp', signAt: 'right', heightM: 4.6 },
  // r25-i 2026-11-29, newest panorama: dark green front, green flat awning, clear glass.
  'o-sole-mio-68570': { name: 'O Sole Mio', frame: '#ecebe6', doorHex: '#2a2c2e', wall: '#1f3328', fascia: '#1f3328', fasciaH: 0.35, text: 'O SOLE MIO', textH: 0.18, letters: '#e8e2d4', span: [1.5, 5.3], bays: 'd:0.8 W:2.0 d:0.7', transom: true, heightM: 3.9, awning: 'flat', awningHex: '#2a5a3a' },
  'obalade-suya-55235': { name: 'In t Vierde Baarsje', frame: '#2a2c2e', wall: '#6a3a2a', fascia: false, text: '', span: [0.6, 15.3], bays: 'W:2.8 B:1.0 W:2.8 B:1.1 W:2.8 B:1.2 W', grid: [2, 1], signs: [{ text: 'RESTAURANT', x: [0.7, 3.2], z: [3.2, 3.6], letters: '#ecebe6', board: '#2a2c2e' }, { text: 'RESTAURANT', x: [4.3, 6.9], z: [3.2, 3.6], letters: '#ecebe6', board: '#2a2c2e' }, { text: 'INDIAN DINNER', x: [8.2, 10.6], z: [3.2, 3.6], letters: '#1d1d1f', board: '#d8b030' }, { text: 'INDIAN DINNER', x: [12.2, 14.7], z: [3.2, 3.6], letters: '#1d1d1f', board: '#d8b030' }], plants: true, heightM: 3.7 },
  'oceania-40557': { name: 'Oceania', frame: '#2a2420', wall: '#2a2420', fascia: '#2a2420', fasciaH: 0.8, text: 'OCEANIA', letters: '#c8602a', span: [1.3, 9.7], bays: 'W W D:1.0 W W', grid: [2, 2], awning: 'canopy', awningHex: '#3a3c40', awningText: { text: 'OCEANIA FINE DINING SEAFOOD & WINE', letters: '#c89a40' }, plants: true, heightM: 4.6 },
  'ode-aan-de-amstel-40353': { name: 'Ode aan de Amstel', frame: '#8a8478', wall: '#c8bfa8', fascia: false, text: '', span: [3.7, 19.7], bays: 'W W W W W W W W', grid: [2, 1], heightM: 3.6, facade: { outline: [[0, 7.0], [21.6, 7.0]], hex: '#c8bfa8', ribs: '#b8af98', windows: [{ xs: [4.6, 6.8, 9.0, 11.2, 13.4, 15.6, 17.8], rows: [[5.4, 6.8]], w: 2.0, frameHex: '#8a8478' }] } },
  'olijfje-65616': null,
  // r25-i 2026-11-29, newest panorama: dark wall and awning.
  'omahe-72216': { name: 'Omahe', frame: '#2a2c2e', wall: '#3a3c40', fascia: false, text: '', span: [2.6, 7.6], bays: 'W', grid: [4, 1], awning: 'flat', awningHex: '#2a2c2e', heightM: 3.6 },
  // r25-i 2026-11-29, newest panorama: black front, white letters, black canopy, clear glass.
  'omg-burger-79311': { name: 'OMG!', frame: '#2a2c2e', doorHex: '#2a2c2e', wall: '#2a2c2e', fascia: '#1d1d1f', fasciaH: 0.6, text: 'OMG!   OMG!', letters: '#ecebe6', span: [0, 8.1], bays: 'W:2.6 d:0.8 B:0.3 d:0.7 W', terrace: true, plants: true, heightM: 4.2, awning: 'canopy', awningHex: '#1d1d1f' },
  'ons-dorpje-21431': null,
  // r25-i 2026-11-29, newest panorama: dark AMSTEL BIER / ORESTI'S board, no awning.
  'oresti-s-taverna-62627': { name: "Oresti's", frame: '#ecebe6', wall: '#3a3c40', buildingHex: '#3a3c40', fascia: '#2a2c2e', fasciaH: 0.4, text: "AMSTEL BIER   ORESTI'S", span: [0.3, 7.8], bays: 'W:1.5 W:2.1 B:0.3 W:2.1 W:1.5', windows: 'arched', glass: '#5a4a38', terrace: true, heightM: 4.4, letters: '#ecebe6' },
  'oriental-city-78751': { name: 'Golden Chopsticks', frame: '#2a2c2e', wall: '#ece6d6', buildingHex: '#ece6d6', fascia: '#ece6d6', fasciaH: 0.3, text: '', span: [0, 19.3], bays: 'W W W W W W W W', grid: [2, 2], awning: 'flat', awningHex: '#b8282a', signs: [{ text: 'RESTAURANT GOLDEN CHOPSTICKS', x: [9.9, 14.0], z: [3.1, 3.4], letters: '#2a2c2e' }], plants: true, terrace: true, heightM: 3.7 },
  'osteria-bella-ciao-73586': null,
  // Sheet 18.
  'otaru-91498': { name: 'Otaru', frame: '#e8e2d4', doorHex: '#e8e2d4', wall: '#e8e2d4', fascia: false, text: '', span: [6.2, 13.0], bays: 'C:2.2 B:1.4 W:1.0 B:0.6 W:1.0 B', shutters: '#8a6a4a', signs: [{ text: 'OTARU', x: [9.8, 12.6], z: [3.5, 3.9], letters: '#2a2c2e', board: '#ecebe6' }], heightM: 4.0 },
  // r25-i 2026-11-29, newest panorama: now O Tem Ba: red board, white letters, no awning.
  'otemba-61722': { name: 'O Tem Ba', frame: '#2a2c2e', wall: '#ecebe6', pilaster: '#ecebe6', fascia: '#b8282a', fasciaH: 0.6, text: 'O TEM BA', letters: '#ecebe6', span: [0.3, 12.2], bays: 'P:0.3 W P:0.3 W P:0.3 W P:0.3 W P:0.3 W P:0.3', terrace: true, heightM: 4 },
  'otemba-ramen-36441': { name: 'Otemba', frame: '#ecebe6', doorHex: '#1d1d1f', wall: '#7a4a38', fascia: '#2a2c2e', fasciaH: 0.25, text: 'OTEMBA', textAt: [3.0, 6.0], textH: 0.15, letters: '#ecebe6', span: [1.2, 13.8], bays: 'W:0.9 B:0.9 d:0.8 B:0.8 W:0.8 B:0.9 W:0.8 B:0.9 W:0.8 B:0.9 W:0.8 B:0.9 d:0.8 B', heightM: 3.6 },
  'pad-thai-72000': { name: 'Pad Thai', frame: '#3a5a3a', wall: '#ece6d6', fascia: '#2f4a3a', fasciaH: 0.35, text: 'PAD THAI', letters: '#ecebe6', span: [0.2, 2.9], bays: 'W:2.0 d:0.6', banner: { hex: '#b8282a' }, heightM: 3.4 },
  'paik-s-noodle-75231': null,
  'palladio-70190': { name: 'Palladio', frame: '#1d1d1f', doorHex: '#1d1d1f', wall: '#4a4c4e', fascia: false, text: '', span: [0.6, 5.4], bays: 'W:2.9 B:0.3 d:0.7 B', grid: [3, 2], awning: 'flat', awningHex: '#1d1d1f', lanterns: true, heightM: 3.8 },
  'paloma-blanca-60566': { name: 'CoffeeRoastery', frame: '#2a2c2e', wall: '#2a2c2e', fascia: false, text: '', span: [3.2, 10.0], bays: 'W D:1.0 W', grid: [2, 1], awning: 'box', awningHex: '#1d1d1f', awningText: { text: 'COFFEE ROASTERY', letters: '#ecebe6' }, plants: true, heightM: 4.0 },
  'pancakes-amsterdam-aan-t-ij-77894': null,
  'pannenkoekerij-gansi-87577': null,
  'papa-ali-mix-grill-82440': { name: 'Papa Ali', frame: '#2a2c2e', doorHex: '#2a2c2e', wall: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.7, text: 'PAPA MIX GRILL', letters: '#c8282a', span: [0.4, 4.9], bays: 'B:0.3 d:0.8 B:0.2 W', grid: [2, 2], terrace: true, heightM: 4.4 },
  // Respecced 2026-11-29 from the 2024-09-04 panorama (David: "wtf is this hideousness"): a white front and board, red
  // letters, a dark green awning over the window, ordinary shop height; the old mint wall and 5 m box were a misread.
  'pasta-e-pizza-62433': { name: 'Pasta e Pizza', frame: '#2f4a3a', doorHex: '#2f4a3a', wall: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.6, text: 'PASTA E PIZZA', letters: '#c8282a', span: [0.9, 6.0], bays: 'W:2.8 B:0.2 d:0.6 B:0.2 d:0.6', awning: 'flat', awningHex: '#2a4a36', awningOver: [0, 0], heightM: 3.8 },
  'pasta-paradijs-52857': { name: 'Pasta Paradijs', frame: '#2a2a2c', doorHex: '#8a3a20', wall: '#2a2a2c', fascia: '#ecebe6', fasciaH: 0.6, text: 'PASTA PARADIJS', letters: '#c8282a', span: [0, 5.1], bays: 'd:0.9 W:2.6 d:0.8', heightM: 3.9 },
  'pastai-60962': null,
  'pastini-72218': { name: 'Pastini', frame: '#ecebe6', wall: '#ecebe6', fascia: '#2a2c2e', fasciaH: 0.5, text: 'PASTINI', letters: '#d8d4cc', span: [0.4, 3.7], bays: 'W', grid: [3, 3], heightM: 3.4, facade: { outline: [[0.4, 6.2], [3.7, 6.2]], hex: '#ecebe6', windows: [{ xs: [2.0], rows: [[4.0, 5.8]], w: 2.4, frameHex: '#ecebe6' }] } },
  'pata-negra-71777': { name: 'Pata Negra', frame: '#4a3a1c', wall: '#c8a040', pilaster: '#c8a040', fascia: false, text: '', span: [0, 10.5], bays: 'P:0.6 W P:0.4 W P:0.4 C:1.6 P:0.4 W P:0.6', grid: [2, 2], awning: 'flat', awningHex: '#2a2c2e', pattern: { kind: 'tiles', a: '#c8a040', b: '#9a5a2a', on: 'plinth' }, terrace: true, heightM: 4.6 },
  'pepenero-64223': { name: 'Pepenero', frame: '#2a2c2e', wall: '#ece6d6', fascia: false, text: '', span: [0, 7.4], bays: 'W:5.2 B:0.3 d:1.0 B', windows: 'big', awning: 'flat', awningHex: '#2a2a2c', awningText: { text: 'RISTORANTE', letters: '#ecebe6' }, awningOver: [0, 0], lanterns: true, plants: true, heightM: 3.8 },
  // Sheet 19.
  'pepenero-cucina-pizza-99914': { name: 'PepeNero', frame: '#5a5c5e', wall: '#e8e2cc', buildingHex: '#e8e2cc', fascia: false, text: '', span: [1.1, 9.7], bays: 'W W B:1.3 W W', grid: [2, 2], signs: [{ text: 'PEPENERO', x: [4.6, 6.0], z: [3.3, 3.8], letters: '#f2efe8', board: '#1d1d1f' }], heightM: 4.2 },
  // r25-i 2026-11-29, newest panorama: off-white awning.
  'peperoncino-84094': { name: 'Peperoncino', frame: '#2a2c2e', wall: '#e8e6e0', fascia: false, text: '', span: [1.2, 6.8], bays: 'W:3.6 B:0.4 D:0.8 B', awning: 'flat', awningHex: '#e8e4dc', awningOver: [0, 0], signs: [{ text: 'PEPERONCINO', x: [1.8, 3.7], z: [3.3, 3.6], letters: '#9a2a24', board: '#ecebe6' }], terrace: true, heightM: 4 },
  'perla-di-roma-48686': { name: 'Perla di Roma', frame: '#5a2a24', wall: '#e8e2cc', buildingHex: '#8a3a2a', fascia: '#ecebe6', fasciaH: 0.6, text: 'PERLA DI ROMA', textAt: [5.0, 12.6], letters: '#a8231c', span: [0.9, 13.6], bays: 'W W D:1.2 W W W', grid: [2, 1], awning: 'dutch', awningHex: '#a8231c', awningOver: [2, 3], plants: true, heightM: 4.0 },
  // r25-i 2026-11-29: business gone (closed, curtained); shop-templates.json (OSM 2026-11-14) still draws its eatery template with the old name.
  'petit-caron-73912': null,
  'pho-viet-76172': { name: 'I Love Sushi', frame: '#8a3b12', wall: '#8a3b12', fascia: '#8a3b12', fasciaH: 0.5, text: '', span: [0.8, 9.4], bays: 'W W D:1.1 W:1.6', transom: true, glass: '#5a4a38', awning: 'scalloped', awningHex: '#8a3b12', signs: [{ text: 'I LOVE SUSHI', x: [3.6, 5.1], z: [2.6, 2.9], letters: '#ecebe6' }], heightM: 4.6 },
  'pica-pica-90102': { name: 'Pica Pica', frame: '#3a2a22', wall: '#3a2a22', fascia: '#1d1d1f', fasciaH: 0.4, text: '', span: [0.6, 14.4], bays: 'W W W W D:1.0 W W W W', grid: [2, 2], glass: '#5a4a38', plants: true, terrace: true, heightM: 3.9 },
  'picchino-53915': null,
  // r25-i 2026-11-29, newest panorama: black PIDE DUNYASI board.
  'pide-dunyas-78723': { name: 'Pide Dünyası', frame: '#2a2c2e', doorHex: '#2a2c2e', wall: '#ecebe6', fascia: '#1d1d1f', fasciaH: 0.7, text: 'PIDE DUNYASI', letters: '#ecebe6', span: [4.9, 10.8], bays: 'd:0.7 B:0.4 W:3.2 B:0.4 d:0.6', heightM: 4.2 },
  'piet-de-leeuw-80082': { name: 'Piet de Leeuw', frame: '#1d1d1f', doorHex: '#1d1d1f', wall: '#e8e6e0', pilaster: '#e8e6e0', buildingHex: '#3a3a3c', fascia: '#1d1d1f', fasciaH: 0.4, text: '', span: [0.5, 5.6], bays: 'P:0.3 W P:0.3 d:0.8 P:0.3 W P:0.3', grid: [2, 2], glass: '#5a4a38', sign: 'lamp', signAt: 'left', heightM: 4.0 },
  'pizza-project-64561': { name: 'Pizza Project', frame: '#2a2c2e', wall: '#8a5a44', fascia: false, text: '', span: [0, 9.9], bays: 'W:2.6 B:2.1 W', awning: 'dutch', awningHex: '#c8282a', awningSegments: [{ x: [0, 2.6] }, { x: [4.5, 9.9] }], signs: [{ text: 'PIZZA PROJECT', x: [7.4, 9.9], z: [3.9, 4.4], letters: '#f2efe8' }], plants: true, heightM: 4.0 },
  'pizza-project-bar-69760': { name: "d&a Hummus Bistro", frame: '#2a2c2e', wall: '#3a3a36', fascia: false, text: '', span: [0, 8.0], bays: 'W W W W', grid: [2, 1], awning: 'flat', awningHex: '#a89a6a', awningText: { text: 'D&A HUMMUS BISTRO', letters: '#ecebe6' }, terrace: true, heightM: 3.8 },
  'pizza-taxi-da-paolo-seba-66100': { name: 'Paolo & Seba', frame: '#ece6d6', doorHex: '#7a3a20', wall: '#ece6d6', fascia: '#ece6d6', fasciaH: 0.5, text: '', span: [0, 5.3], bays: 'D:0.9 B:0.2 W:2.8 B:0.2 d:0.6', transom: true, signs: [{ text: 'PAOLO & SEBA', x: [2.6, 4.0], z: [3.5, 3.85], letters: '#ecebe6', board: '#2a2c2e' }], heightM: 4.6 },
  'pizzeria-steakhouse-ijburg-80574': null,
  'plato-loco-19305': { name: 'Plato Loco', frame: '#1d1d1f', wall: '#8a8c8e', pilaster: '#8a8c8e', fascia: false, text: '', span: [1.6, 6.1], bays: 'P:0.4 W P:0.4', glass: '#2a3a3a', plants: true, heightM: 3.8 },
  'proper-indofood-75795': null,
  'rainbowls-35465': { name: 'Rainbowls', frame: '#2a2a2c', wall: '#e8e2d4', fascia: false, text: '', span: [6.6, 11.0], bays: 'B:0.3 W:3.0 B', glass: '#5a4a38', awning: 'flat', awningHex: '#1f1f1f', heightM: 3.8 },
  // Sheet 20.
  'ramen-city-37023': null,
  'ramen-ism-78019': { name: 'Ramen-ism', frame: '#2a2c2e', wall: '#e8e2d4', pilaster: '#e8e2d4', fascia: false, text: '', span: [0.3, 5.1], bays: 'P:0.3 d:0.7 P:0.3 W P:0.3 W P:0.3', transom: true, heightM: 4.6 },
  // r25-i 2026-11-29, newest panorama: white wall, red board.
  'rangla-punjab-61813': { name: 'Rangla Punjab', frame: '#ece6d6', wall: '#ecebe6', fascia: '#b8282a', fasciaH: 0.4, text: 'RANGLA PUNJAB', letters: '#ecebe6', span: [0, 2.6], bays: 'W', heightM: 3.6 },
  // r25-i 2026-11-29, newest panorama: dark frame, brown wall, no rollers.
  'rasoi-74500': { name: 'Rasoi', frame: '#2a2c2e', doorHex: '#7a3a24', wall: '#4a3e38', fascia: false, text: '', span: [0.5, 6.5], bays: 'W:3.6 B:1.3 d:0.7 B', awning: 'flat', awningHex: '#d8d4ca', awningOver: [0, 0], heightM: 3.6 },
  'reijnders-68746': { name: 'Reijnders', frame: '#4a2014', wall: '#4a2014', fascia: '#2a1410', fasciaH: 0.6, text: '', span: [0, 6.1], bays: 'W:1.7 P:0.4 B:0.2 D:0.9 B:0.3 P:0.4 W', grid: [1, 2], transom: true, signs: [{ text: 'CAFE', x: [0.2, 1.5], z: [4.85, 5.25], letters: '#c8282a', board: '#ecebe6' }, { text: 'TAPPERIJ', x: [2.1, 3.6], z: [4.85, 5.25], letters: '#c8282a', board: '#ecebe6' }, { text: 'REYNDERS', x: [4.3, 5.9], z: [4.85, 5.25], letters: '#c8282a', board: '#ecebe6' }], lanterns: true, terrace: true, heightM: 5.4 },
  // r25-i 2026-11-29, newest panorama: grey stone base.
  'renato-s-osteria-32916': { name: "Renato's", frame: '#2a4a8a', doorHex: '#2a4a8a', wall: '#9c9e9a', pilaster: '#9c9e9a', fascia: '#2a4a8a', fasciaH: 0.3, text: '', span: [2, 12], bays: 'W:1.6 P:0.7 W:0.8 P:0.6 C:1.6 B:0.6 W:2.0 B:0.5 d:0.8 B', grid: [2, 2], heightM: 3.6 },
  'restaurant-212-71575': null,
  'restaurant-asian-fantasy-14927': null,
  'restaurant-ja-36832': null,
  'restaurant-klaproos-35403': { name: 'Uku', frame: '#2f6f7a', wall: '#2f6f7a', fascia: false, text: '', span: [0, 9.6], bays: 'B:2.3 C:3.4 B', signs: [{ text: 'UKU', x: [7.3, 8.6], z: [3.6, 4.4], letters: '#ecebe6', board: '#7a4a2a' }], heightM: 3.8, facade: { outline: [[0, 6.0], [9.6, 6.0]], hex: '#2f6f7a', ribs: '#2a5f6a', windows: [{ xs: [1.4, 3.5, 5.6, 7.7], rows: [[4.6, 5.6]], w: 1.6, frameHex: '#2a4a50' }] } },
  'restaurant-lastage-82260': { name: 'Lastage', frame: '#e8e6e0', wall: '#2c3036', fascia: '#e8e6e0', fasciaH: 0.25, text: '', span: [0.9, 4.1], bays: 'W D:0.9', grid: [2, 1], transom: true, plants: true, heightM: 4.6 },
  'restaurant-sallora-51279': null,
  // r25-i 2026-11-29, newest panorama: navy front.
  'restaurant-shiva-79404': { name: 'Shiva', frame: '#1f2a4a', doorHex: '#1f2a4a', wall: '#1f2a4a', fascia: '#1f2a4a', fasciaH: 0.4, text: '', span: [0, 5], bays: 'd:0.8 W:2.6 d:0.8 B', transom: true, grid: [3, 2], glass: '#3a3434', heightM: 4.4 },
  'ricardo-s-63107': { name: 'Rongsen', frame: '#ecebe6', doorHex: '#ecebe6', wall: '#ecebe6', buildingHex: '#ecebe6', fascia: false, text: '', span: [7.5, 14.4], bays: 'W:2.1 B:0.4 C:1.6 B:0.2 W:2.0', grid: [5, 4], signs: [{ text: 'RONGSEN', x: [7.6, 14.4], z: [3.5, 4.3], letters: '#ecebe6', board: '#3a4a6a' }], heightM: 4.6 },
  'rijnbar-80338': { name: 'Rijnbar', frame: '#e8e6e0', wall: '#6a4a3a', plinth: '#4a3a32', fascia: '#e8e6e0', fasciaH: 0.2, text: '', span: [1.0, 12.4], bays: 'd:0.8 B:1.4 W:3.0 B:0.9 D:0.8 B:0.7 W:2.8 B', grid: [1, 1], transom: true, sign: 'round', signHex: '#2f7a3a', heightM: 3.6 },
  'rijsel-36544': null,
  // Sheet 21.
  'ristorante-papa-carlo-82585': { name: 'Papa Carlo', frame: '#3a2a22', doorHex: '#3a2a22', wall: '#5a2a24', fascia: false, text: '', span: [1.9, 4.4], bays: 'W:0.6 C:1.3 W:0.6', transom: true, heightM: 4.0 },
  'ristorante-pizzeria-monte-verde-65953': { name: 'Café Buiten', frame: '#4a2414', doorHex: '#4a2414', wall: '#4a2414', fascia: '#1f4d3a', fasciaH: 0.4, text: 'DRINKEN & ETEN       CAFE BUITEN', letters: '#ecebe6', span: [0, 13.3], bays: 'W:2.0 C:1.6 W:1.0 C:1.8 W:1.0 B:0.3 W:3.4 B', transom: true, grid: [1, 2], glass: '#5a4a38', heightM: 4.6 },
  'ron-gastrobar-32011': { name: 'Ron Gastrobar', frame: '#e8e6e0', wall: '#e8e6e0', fascia: '#e8e6e0', fasciaH: 0.3, text: '', span: [0, 16.9], bays: 'W W W W W W W', grid: [2, 1], awning: 'canopy', awningHex: '#ecebe6', terrace: true, plants: true, heightM: 4.2 },
  // r25-i 2026-11-29, newest panorama: red ROOPRAM letters.
  'roopram-roti-55550': { name: 'Roopram', frame: '#ecebe6', doorHex: '#2a2c2e', wall: '#c8ccd0', fascia: '#c8ccd0', fasciaH: 0.6, text: 'ROOPRAM', span: [0.8, 6.6], bays: 'd:0.8 B:0.4 W:1.0 W:1.6 W:1.0 B', transom: true, heightM: 4.4, letters: '#c8282a' },
  'rossi-sandwiches-31005': null,
  'roum-cafe-61185': { name: 'Roum', frame: '#ecebe6', doorHex: '#1d1d1f', wall: '#ecebe6', fascia: false, text: '', span: [0, 6.2], bays: 'W:2.6 B:0.4 d:0.8 B:0.4 W', grid: [2, 2], awning: 'flat', awningHex: '#1d1d1f', awningOver: [0, 0], terrace: true, heightM: 4.2 },
  'royal-fook-long-42162': { name: 'Royal Fook Long', frame: '#3a3d40', wall: '#3a3d40', fascia: false, text: '', span: [0, 25.3], bays: 'W W W W W D:1.6 W W', grid: [3, 1], glass: '#5a3a38', awning: 'canopy', awningHex: '#c8c4bc', signs: [{ text: 'ROYAL FOOK LONG', x: [17.4, 20.0], z: [3.0, 3.3], letters: '#ecebe6' }], heightM: 3.6 },
  'royal98-53823': null,
  'royalvis-traiteur-18311': { name: 'Royal Med', frame: '#2a2c2e', wall: '#7a4a38', fascia: '#3a4a7a', fasciaH: 0.5, text: 'ROYAL MED.', letters: '#ecebe6', span: [2.3, 10.6], bays: 'W:3.0 B:0.3 D:1.0 B:0.3 W:3.0', rollers: '#2a3a6a', awning: 'flat', awningHex: '#1d1d1f', heightM: 4.6 },
  'rue-la-bastille-77670': { name: 'Rue la Bastille', frame: '#3a3a36', doorHex: '#1d1d1f', wall: '#3a3a36', fascia: '#3a3a36', fasciaH: 0.3, text: '', span: [0, 4.5], bays: 'W:2.3 B:0.2 d:0.8 B', transom: true, glass: '#5a4a38', heightM: 4.0 },
  'rufus-restaurant-57012': { name: 'Rufus', frame: '#1d1d1f', wall: '#1d1d1f', fascia: '#1d1d1f', fasciaH: 0.6, text: '', span: [5.6, 10.6], bays: 'd:0.8 B:0.4 W W', glass: '#5a4a38', terrace: true, heightM: 4.4 },
  'sab-s-deli-36070': { name: "Sab's", frame: '#3a2a22', doorHex: '#7a3a24', wall: '#7a4a38', fascia: false, text: '', span: [2.0, 9.0], bays: 'W:3.2 B:0.4 D:1.0 W', grid: [1, 2], awning: 'flat', awningHex: '#2f5a40', awningText: { text: 'DELI  PRIVATE DINING  CATERING', letters: '#ecebe6' }, terrace: true, plants: true, heightM: 3.8 },
  'sababa-58581': { name: 'Sababa', frame: '#6a6c6a', pilaster: '#e8dfc8', doorHex: '#6a6c6a', wall: '#e8dfc8', plinth: '#e8dfc8', buildingHex: '#e8dfc8', fascia: false, text: '', shift: -1.1, span: [1.1, 9.1], bays: 'P:0.4 W:0.8 C:0.9 W:0.8 P:0.6 d:1.3 P:0.6 O:2.2 P:0.4', signs: [{ text: 'TABAKSHOP BELL', x: [1.5, 3.4], z: [3.0, 3.3], letters: '#f2f0ea', board: '#5a5a58' }, { text: 'BELL & BEL', x: [3.4, 4.4], z: [2.9, 3.6], letters: '#f2f0ea', board: '#c8282a' }], heightM: 3.9 },
  'saeed-s-curry-house-54207': null,
  // r25-i 2026-11-29, newest panorama: white front, dark board.
  'sagardi-72053': { name: 'Sagardi', frame: '#ecebe6', wall: '#ecebe6', fascia: '#2a2c2e', fasciaH: 0.4, text: 'SAGARDI', letters: '#d8d4cc', span: [0, 4.9], bays: 'W D:0.9 W', grid: [2, 2], heightM: 3.6 },
  // r25-i 2026-11-29, newest panorama: grey board, dark flat awning.
  'sahan-92837': { name: 'Sahan', frame: '#2a2c2e', wall: '#2a2c2e', fascia: '#4a4c50', fasciaH: 0.9, text: 'SAHAN', textAt: [1, 6], letters: '#ecebe6', span: [0, 11.2], bays: 'W W W W W W', grid: [2, 2], glass: '#5a4a38', terrace: true, plants: true, heightM: 4.4, awning: 'flat', awningHex: '#2a2c2e' },
  // Sheet 22.
  'salento-latino-78584': { name: 'Tropico', frame: '#3a3d40', wall: '#3a3d40', fascia: false, text: '', span: [0, 7.6], bays: 'W:3.6 B:0.4 W', grid: [3, 2], awning: 'flat', awningHex: '#b8282a', awningOver: [0, 0], signs: [{ text: 'TROPICO', x: [1.5, 4.4], z: [4.0, 4.6], letters: '#2a2c2e', board: '#ecebe6' }], heightM: 4.6 },
  'salvatorica-74729': { name: 'Salvatorica', frame: '#2a2c2e', wall: '#7a5a48', pilaster: '#8a8480', fascia: '#8a8480', fasciaH: 0.3, text: '', span: [1.6, 19.4], bays: 'W:4.0 P:0.4 W:4.4 P:0.4 W:4.6 P:0.4 W', grid: [3, 2], heightM: 4.4 },
  'sama-sebo-65990': { name: 'Sama Sebo', frame: '#ecebe6', wall: '#7a4a38', fascia: '#3a2a22', fasciaH: 0.3, text: '', span: [0, 15.0], bays: 'W:1.8 B:1.1 W:1.8 B:0.4 W:2.4 B:2.1 W:1.6 B', grid: [2, 2], signs: [{ text: 'INDONESISCH RESTAURANT', x: [3.7, 5.5], z: [2.0, 2.4], letters: '#ecebe6' }, { text: 'TAKE AWAY', x: [11.0, 12.6], z: [2.3, 2.6], letters: '#2a2c2e', board: '#ecebe6' }], lanterns: false, heightM: 3.6 },
  'samba-kitchen-59252': { name: 'Samba Kitchen', frame: '#ecebe6', wall: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.4, text: 'SAMBA KITCHEN', letters: '#3a7a3a', span: [0, 5.0], bays: 'd:0.7 B:0.3 W', rollers: '#5a7a9a', graffiti: ['#ecebe6', '#2a5a9a', '#3a8a4a'], terrace: true, heightM: 3.6 },
  'sapporo-ramen-sora-35936': { name: 'Sora', frame: '#ecebe6', wall: '#ecebe6', fascia: false, text: '', span: [2.0, 3.9], bays: 'W', windows: 'arched', grid: [2, 2], heightM: 3.4 },
  // r25-i 2026-11-29, newest panorama: oxblood front, cream letters, grey rollers, a door and two windows, no canopy.
  'scheltema-67522': { name: 'Scheltema', frame: '#7a2a24', wall: '#7a2a24', fascia: '#4a2a20', fasciaH: 0.4, text: 'CAFE SCHELTEMA RESTAURANT', letters: '#e8e2d4', span: [0, 6.4], bays: 'D:1.0 W W', rollers: '#9a9c9e', heightM: 4.4 },
  'schiller-78854': { name: 'NH Schiller', frame: '#3a3d40', wall: '#e3dcc8', fascia: '#2a3550', text: '', span: [0, 32.5], bays: 'W W W W B:0.6 D:4.6 B:0.8 W W W W W', grid: [2, 1], awning: 'flat', awningHex: '#3a4560', signs: [{ text: 'NH SCHILLER', x: [13.3, 20.8], z: [4.75, 5.5], letters: '#6a6a6a', board: '#e3dcc8' }], terrace: true, heightM: 5.4 },
  // r25-i 2026-11-29: business gone (now Noodlebar by New Season); shop-templates.json (OSM 2026-11-14) still draws its eatery template with the old name.
  'seafood-bistro-78815': null,
  'seasons-restaurant-75049': { name: 'Seasons', frame: '#ece6d6', doorHex: '#7a1f22', wall: '#3a3a3c', pilaster: '#ece6d6', fascia: false, text: '', span: [0, 6.0], bays: 'd:0.9 P:0.3 W:2.6 P:0.3 d:0.9 B', transom: true, glass: '#4a3a30', heightM: 4.6 },
  'semai-52074': { name: 'Semai', frame: '#ecebe6', doorHex: '#ecebe6', wall: '#5a3a2c', fascia: '#2a2c2e', fasciaH: 0.6, text: 'ERITREAN ETHIOPIAN   SEMAI', letters: '#ecebe6', span: [0.8, 9.0], bays: 'W:2.0 B:0.6 C:1.0 W:2.6 B', grid: [3, 2], heightM: 4.6, facade: { outline: [[0, 6.0], [19.8, 6.0]], hex: '#6a9a9a', ribs: '#5a8a8a', windows: [{ xs: [4.6, 8.0, 12.0, 16.0], rows: [[4.8, 5.8]], w: 3.0, frameHex: '#2a2c2e' }] } },
  'semhar-74838': { name: 'Semhar', frame: '#2a2c2e', wall: '#7a1f1a', fascia: '#7a1f1a', fasciaH: 0.6, text: 'ERITREAN ETHIOPIAN RESTAURANT', textAt: [5.0, 9.8], textH: 0.25, letters: '#d8b040', span: [0, 9.8], bays: 'W W W W W', grid: [3, 2], heightM: 4.4 },
  'senayan-73612': { name: 'Senayan', frame: '#ecebe6', doorHex: '#2a2c2e', wall: '#3a3634', pilaster: '#ecebe6', fascia: '#ecebe6', fasciaH: 0.4, text: '', span: [0.4, 5.5], bays: 'P:0.3 W P:0.3 W P:0.3 d:0.7 P:0.3', heightM: 4.0 },
  'seth-takeout-76929': { name: 'Seth', frame: '#ecebe6', doorHex: '#2a2c2e', wall: '#ecebe6', buildingHex: '#3a3634', fascia: false, text: '', span: [0, 2.4], bays: 'W:1.4 d:0.8 B', grid: [2, 2], heightM: 3.6 },
  'sham-87688': { name: 'Sham', frame: '#1d1d1f', wall: '#1d1d1f', fascia: '#1d1d1f', fasciaH: 1.0, text: 'SHAM', textAt: [1.5, 4.5], letters: '#c9a227', pattern: { kind: 'tiles', a: '#1d1d1f', b: '#4a3a1c', on: 'fascia' }, span: [0, 7.0], bays: 'W W W W W', windows: 'arched', glass: '#5a4a38', terrace: true, heightM: 5.0 },
  'sham-maza-80856': { name: 'Sham Maza', frame: '#2a2a28', wall: '#2a2a28', fascia: '#2a2a28', fasciaH: 0.5, text: '', span: [0, 6.0], bays: 'W W', grid: [2, 1], awning: 'canopy', awningHex: '#3a3a36', heightM: 4.0 },
  'sherpa-39376': { name: 'Sherpa', frame: '#2a2c2e', wall: '#2a2c2e', fascia: '#2a2c2e', fasciaH: 0.5, text: 'NEPALESE - TIBETAN - INDIAN', letters: '#ecebe6', span: [7.3, 12.5], bays: 'W D:1.0 W', grid: [1, 2], glass: '#5a4a38', heightM: 4.0 },
  // Sheet 23.
  'shiki-79220': null,
  'sichuan-food-68478': { name: 'Sichuan Food', frame: '#2a2420', wall: '#2a2420', fascia: false, text: '', span: [0, 5.1], bays: 'W:1.0 D W W', grid: [1, 2], awning: 'flat', awningHex: '#b8a860', awningText: { text: 'SICHUAN FOOD', letters: '#6a5a2a' }, terrace: true, heightM: 3.4 },
  'silk-road-kebab-house-80959': { name: 'Silk Road', frame: '#2a2c2e', wall: '#2a2c2e', fascia: '#1d1d1f', fasciaH: 0.6, text: 'SILK ROAD KEBAB HOUSE', letters: '#ecebe6', span: [13.6, 18.0], bays: 'W D:1.0 W', heightM: 3.6 },
  'sinne-35937': { name: 'Sinne', frame: '#3a3d40', wall: '#2a2c2e', fascia: '#2a2c2e', text: '', span: [0, 5.0], bays: 'D W', grid: [2, 1], awning: 'flat', awningHex: '#5a5d60', heightM: 4.6 },
  // r25-i 2026-11-29, newest panorama: SWINCKELS' board in gold, banner BAR - RESTAURANT 'T VLIEGERTJE, no logo.
  't-vliegertje-36397': { name: "'t Vliegertje", frame: '#2a1f1a', wall: '#1d1d1f', fascia: '#1d1d1f', fasciaH: 0.9, text: "SWINCKELS'", textAt: [1.4, 7], letters: '#d8c08a', banner: { hex: '#1d1d1f', text: "BAR - RESTAURANT 'T VLIEGERTJE", letters: '#ecebe6' }, span: [0, 9.7], bays: 'W W W D:0.8 W W', grid: [1, 2], terrace: true, heightM: 4.9 },
  'vermeer-82718': { name: 'Vermeer', frame: '#1d1d1f', wall: '#8a8a86', plinth: '#8a8a86', fascia: '#8a8a86', fasciaH: 0.3, text: '', span: [0.2, 4.4], bays: 'B:0.3 W:0.8 B:0.4 W:0.8 B:0.4 W:0.8 B', grid: [1, 2], heightM: 3.6 },
  'vinkeles-74123': null,
};
