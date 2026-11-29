// Named bridge houses (lane r24-c-20261129, note c361c847). scripts/own-ground/bridge-houses.ts --check pins each: the
// class bridgeHouseSeat gives it and its base (scene z) within tolM; a 'pier' house stands at least 1 m over the water.
import type { BridgeHouseKind } from './bridgeHouses.js';

export interface BridgeHouseSpot {
  id: string;
  /** What the panorama shows. */
  what: string;
  /** BAG pand id (building-tiles `id` without the NL.IMBAG.Pand. prefix). */
  pand: string;
  lng: number; lat: number;
  kind: BridgeHouseKind;
  /** Pinned base, scene z (the deck top), and the allowed drift. */
  baseM: number; tolM: number;
  /** Feedback note id prefix, panorama. */
  note?: string; pano?: string;
}

export const BRIDGE_HOUSE_SPOTS: readonly BridgeHouseSpot[] = [
  { id: 'kinkerbrug-bridgekeeper', what: "the Kinkerbrug's bridgekeeper's house, on a brick pier from the water to deck height, north-east of the bascule over the Kostverlorenvaart", pand: '0363100012197936', lng: 4.860295, lat: 52.364665, kind: 'pier', baseM: 1.54, tolM: 0.1, note: 'c361c847', pano: 'recording_2025-07-31_12-19-21_00206@197' },
  { id: 'mandelahuisje', what: 'the Mandelahuisje, a bridge post on a brick pier at the water beside OSM bridge way 87241128', pand: '0363100012142328', lng: 4.907779, lat: 52.383755, kind: 'pier', baseM: 1.44, tolM: 0.1, pano: 'recording_2025-09-04_06-44-53_01412@7' },
  { id: 'sloterkade-post', what: 'the Sloterkade bridge post (Hoofddorppleinbuurt), on a pier over the Schinkel arm beside the bascule', pand: '0363100012231091', lng: 4.8534, lat: 52.354887, kind: 'pier', baseM: 0.14, tolM: 0.1, pano: 'b_20241129_0829_Track72_Sphere_00005@100' },
  { id: 'bru0215-kiosk', what: 'the painted kiosk standing on bridge BRU0215', pand: '0363100012178836', lng: 4.89694, lat: 52.371544, kind: 'deck', baseM: 0.67, tolM: 0.1, pano: 'recording_2025-07-03_03-29-47_02988@27' },
];
