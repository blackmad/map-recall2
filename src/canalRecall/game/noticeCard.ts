/**
 * What a landmark card or a neighbourhood card says while you ride (overlay/NoticeCard.tsx). Pure: the runtime
 * (landmarkRuntime.ts) decides when a card is up and which words may be shown, this only shapes them.
 */

import type { PlacePicture } from './placePictures.ts';

export interface NoticeCardModel {
  kind: 'landmark' | 'neighbourhood';
  /** One quiet line above the name: "Museum", or "Entering neighbourhood". */
  label: string;
  name: string;
  body: string;
  /** Lines of body before it is cut; 0 shows it whole. */
  lines: number;
  photoUrl: string;
  /** The place drawn from the game's own city; it stands in the photo's place. */
  picture?: PlacePicture | null;
  /** "Read more", when the card opens into something longer. */
  more: string;
  action: { label: string; done: boolean } | null;
  /** A phone too short for photo and body: name and action on one row. */
  inline: boolean;
  /** The passport stamp just earned here. */
  stamped: boolean;
  /** 0 to 1, in quarters: the card's own transition smooths the steps. */
  opacity: number;
  /** Where the card sits, in page pixels. */
  place: { left: number; bottom: number; maxWidth: number };
}

/** Bracketed pronunciations and foreign spellings that open an encyclopedia article: "(Dutch: … , pronounced [ˈ…])". */
const PRONUNCIATION = /\s*\((?=[^()]*(?:\[[^\]]*[^\x00-\x7f][^\]]*\]|\bpronounced\b|\bpronunciation\b|\buitspraak\b|\/[^/()]*[ˈˌːəɛɔɑɪʊ][^/()]*\/))[^()]*\)/g;

export function withoutPronunciation(text: string): string {
  return text.replace(PRONUNCIATION, '');
}

export function noticeOpacity(alpha: number): number {
  return Math.max(0, Math.min(1, Math.ceil(alpha * 4) / 4));
}

/** A rectangle in the canvas's own units as a corner of the page. */
export function noticePlace(
  rect: { x: number; y: number; width: number; height: number },
  canvas: { left: number; top: number; width: number; height: number },
  units: { width: number; height: number },
  pageHeight: number,
): NoticeCardModel['place'] {
  const kx = canvas.width / units.width, ky = canvas.height / units.height;
  return {
    left: Math.round(canvas.left + rect.x * kx),
    bottom: Math.round(pageHeight - canvas.top - (rect.y + rect.height) * ky),
    maxWidth: Math.round(rect.width * kx),
  };
}
